import {privateBrowser} from './privateBrowser'
import travel from '../worker/travel'
import { DatabaseSync } from 'node:sqlite'
import { createHash, createHmac } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterEach, expect, test, vi } from 'vitest'
import app from '../worker'
import { establish, maintain, type Bindings } from '../worker/connection'

const origin = 'https://hevy-arena.fromfilipecruz.workers.dev'
const base = origin + '/api/auth/hevy'
const ticket = 'a'.repeat(64)
const db = new DatabaseSync(':memory:')
db.exec(readFileSync('migrations/0001_oauth_states.sql', 'utf8'))
db.exec(readFileSync('migrations/0002_connections.sql', 'utf8'))
db.exec(readFileSync('migrations/0003_workout_events.sql', 'utf8'))
db.exec(readFileSync('migrations/0004_reconciliation.sql', 'utf8'))
db.exec(readFileSync('migrations/0005_eligibility.sql', 'utf8'))
db.exec(readFileSync('migrations/0006_private_credentials.sql', 'utf8'))
db.exec(readFileSync('migrations/0008_import_audit.sql', 'utf8'))
db.exec(readFileSync('migrations/0009_evidence_revision.sql', 'utf8'))
db.exec(readFileSync('migrations/0010_private_profiles.sql', 'utf8'))
db.exec(readFileSync('migrations/0011_retained_receipts.sql', 'utf8'))
db.exec(readFileSync('migrations/0013_creation_replay.sql', 'utf8'))
db.exec(readFileSync('migrations/0014_import_mode.sql', 'utf8'))
db.exec(readFileSync('migrations/0015_import_boundary.sql', 'utf8'))
db.exec(readFileSync('migrations/0016_feed_boundary.sql', 'utf8'))
db.exec(readFileSync('migrations/0017_account_visits.sql','utf8'))
db.exec(readFileSync('migrations/0018_visit_calendar.sql','utf8'))
db.exec(readFileSync('migrations/0019_owner_showcase.sql','utf8'))
db.exec(readFileSync('migrations/0020_receipt_calendar_cutoff.sql','utf8'))
db.exec(readFileSync('migrations/0021_private_choices.sql','utf8'))
db.exec(readFileSync('migrations/0007_social.sql','utf8'))
db.exec(readFileSync('migrations/0022_local_updates.sql','utf8'))
db.exec(readFileSync('migrations/0024_profile_locale.sql','utf8'))
const env = {
  ARENA_TOKEN_KEY: btoa('x'.repeat(32)),
  HEVY_CLIENT_ID: 'test', HEVY_CLIENT_SECRET: 'private',
  DB: {
    prepare(sql: string) {
      const stmt = db.prepare(sql)
      function bind(...args: string[]) {
        return {
          bind,
          run: () => stmt.columns().length ? { results: stmt.all(...args) } : { meta: stmt.run(...args) },
          first: () => stmt.get(...args),
          all: () => ({ results: stmt.all(...args) }),
        }
      }
      return bind()
    },
    batch(list: { run(): unknown }[]) {
      db.exec('BEGIN')
      try {
        const results = list.map(s => s.run())
        db.exec('COMMIT')
        return results
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
  },
} as unknown as Bindings
afterEach(() => {
  vi.unstubAllGlobals()
  db.exec('DELETE FROM oauth_states; DELETE FROM connections; DELETE FROM private_profiles; DELETE FROM retained_receipts; DELETE FROM account_visits')
})
function start(from = origin) {
  return app.request(base + '/start', {
    method: 'POST', headers: { Origin: from, 'X-Arena-Consent':'portrait', 'Content-Type': 'text/plain' }, body: ticket,
  }, env)
}
async function begin() {
  db.prepare('INSERT INTO oauth_states VALUES (?, unixepoch()+60)').run(
    'persist:' + createHash('sha256').update(ticket).digest('hex'))
  const response = await start()
  const cookie = response.headers.get('set-cookie')!
  expect(cookie).toMatch(/HttpOnly/i)
  expect(cookie).toMatch(/Secure/i)
  const url = new URL((await response.json()).url)
  expect(url.searchParams.get('redirect_uri')).toBe(base + '/callback')
  expect(url.href).not.toContain('private')
  return (query = 'code=synthetic', browser = cookie.split(';')[0]!) =>
    app.request(base + '/callback?state=' + url.searchParams.get('state') + '&' + query,
      { headers: { Cookie: browser } }, env)
}

test('restricted travel entry denies the pilot binding and gates grants and cron by owner',async()=>{
  const {DB,...secrets}=env
  const owner=createHash('sha256').update('hevy:'+grant.user_id).digest('hex')
  const {config:access,assertion}=privateBrowser()
  const config={...secrets,...access,TRAVEL_ASSETS:{fetch:async()=>new Response('private')},TRAVEL_DB:DB,ARENA_TRAVEL_OWNER:owner}
  const probe=(bindings:typeof config)=>travel.fetch(new Request(origin+'/api/health',{headers:{'Cf-Access-Jwt-Assertion':assertion()}}),bindings,undefined)
  expect((await probe(config)).status).toBe(404)
  db.exec(readFileSync('scripts/travel-owner.sql','utf8'))
  try{
    db.prepare('INSERT INTO travel_owner VALUES(1,?,0)').run(owner)
    expect((await probe(config)).status).toBe(404)
    await expect(travel.scheduled({},config)).rejects.toThrow()
    db.exec('UPDATE travel_owner SET enabled=1')
    expect((await probe({...config,ARENA_TRAVEL_OWNER:'bad'})).status).toBe(404)
    const mixed={...config,DB}
    expect((await probe(mixed as unknown as typeof config)).status).toBe(404)
    expect((await probe(config)).status).toBe(200)
    const asset=async(token:string)=>{
      const req=new Request(origin+'/',{headers:{'Cf-Access-Jwt-Assertion':token}})
      return travel.fetch(req,config,undefined)
    }
    for(const bad of ['',assertion()+'b',assertion({sub:'other'}),assertion({aud:['another']}),
      assertion({exp:0}),assertion({nbf:9999999999}),assertion({iss:'https://wrong.invalid'})]){
      expect((await asset(bad)).status).toBe(404)
    }
    const html=await asset(assertion())
    expect(html.headers.get('Cache-Control')).toContain('no-store')
    expect(await html.text()).toBe('private')
    const privateEnv={...env,ARENA_TRAVEL_OWNER:owner}
    expect(await establish(privateEnv,grant,'e'.repeat(64))).toBe(true)
    const original=db.prepare('SELECT session FROM connections').get()
    expect(await establish(privateEnv,{...grant,user_id:'uninvited'},'f'.repeat(64))).toBe(false)
    expect(db.prepare('SELECT session FROM connections').all()).toEqual([original])
    db.exec("UPDATE connections SET expires=0,account='foreign'")
    expect((await probe(config)).status).toBe(404)
    await expect(travel.scheduled({},config)).rejects.toThrow()
    expect(db.prepare('SELECT session FROM connections').get()).toEqual(original)
    db.prepare('UPDATE connections SET account=?').run(owner)
    await travel.scheduled({},config)
    expect(db.prepare('SELECT session FROM connections').get()).toBeUndefined()
  }finally{db.exec('DROP TABLE travel_owner')}
})

test('invalid invites, foreign origins, wrong browsers and expired states fail closed', async () => {
  const mock = vi.fn()
  vi.stubGlobal('fetch', mock)
  expect((await start()).status).toBe(403)
  expect((await start('https://example.org')).status).toBe(403)
  const finish = await begin()
  expect((await start()).status).toBe(403)
  expect((await finish('code=x', '__Host-arena=' + 'f'.repeat(64))).headers.get('location')).toBe('/#failed')
  db.exec('UPDATE oauth_states SET expires_at = 0')
  expect((await finish()).headers.get('location')).toBe('/#failed')
  expect(mock).not.toHaveBeenCalled()
})

test('declining consumes state without exchanging the code', async () => {
  const mock = vi.fn()
  vi.stubGlobal('fetch', mock)
  const finish = await begin()
  expect((await finish('error=access_denied')).headers.get('location')).toBe('/#declined')
  expect((await finish()).headers.get('location')).toBe('/#failed')
  expect(mock).not.toHaveBeenCalled()
})

const grant = { access_token: 'private', refresh_token: 'rotation', expires_in: 3600, user_id: 'person' }
const workout = { id: 'secret-id', start_time: '2026-10-12T10:00:00Z', title: 'private' }
async function connect(bindings = env) {
  const mock = vi.fn().mockResolvedValueOnce(Response.json(grant))
  vi.stubGlobal('fetch', mock)
  const finish = await begin()
  const response = await finish()
  expect(response.headers.get('location')).toBe('/#connected')
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.text()).toBe('')
  expect((await finish()).headers.get('location')).toBe('/#failed')
  expect(mock.mock.calls[0]?.[1].headers['Content-Type']).toBe('application/x-www-form-urlencoded')
  const cookie = response.headers.getSetCookie().find(s => s.startsWith('__Host-session='))!.split(';')[0]!
  const call = (action: string, from = origin) => app.request(base + '/' + action, {
    method: action === 'session' ? 'GET' : 'POST', headers: { Cookie: cookie, Origin: from, 'X-Arena-Portrait': '1' },
  }, bindings)
  const visit=(body?:object,zone="UTC",current="" )=>app.request(base+'/'+(body?'welcome':'session'),{
    method:body?'POST':'GET',headers:{Cookie:cookie,Origin:origin,'X-Arena-Current':current,'X-Arena-Portrait':'1','X-Arena-Zone':zone,'Content-Type':'application/json'},
    body:JSON.stringify(body)
  },bindings)
  const receipt=(fields:object)=> {
    const body=JSON.stringify({zone:'UTC',...fields})
    return app.request(base+'/vault',{method:'POST',headers:{Cookie:cookie,Origin:origin,
      'Content-Length':String(body.length),'Content-Type':'application/json'},body},bindings)
  }
  return { mock, call, visit, receipt, plain: () => app.request(base+'/session',{headers:{Cookie:cookie}},env) }
}

test('encrypted connection, isolated pagination, deduplication and cascading deletion', async () => {
  const { call, mock } = await connect()
  expect(JSON.stringify(db.prepare('SELECT * FROM connections').get())).not.toMatch(/rotation|private|person/)
  expect(await (await app.request(base + '/session', {}, env)).json()).toEqual({ connected: false })
  for (const page of [1, 2]) {
    db.exec('UPDATE connections SET checked_at=0')
    mock.mockResolvedValueOnce(Response.json({ page, page_count: 2, workouts: [workout] }))
    expect(await (await call('sync')).json()).toEqual({ status: page === 1 ? 'more' : 'complete' })
    expect(mock.mock.calls[page]?.[1].headers.Authorization).toBe('Bearer private')
  }
  expect(await (await call('session')).json()).toMatchObject({ connected: true, total: 1, page: 0 })
  expect(JSON.stringify(db.prepare('SELECT * FROM activity').all())).not.toMatch(/secret-id|private/)
  expect((await call('disconnect', 'https://example.org')).status).toBe(403)
  expect((await call('disconnect')).status).toBe(204)
  expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(0)
  expect(await (await call('session')).json()).toEqual({ connected: false })
})

test('audited imports retry unstable counts and duplicates before publishing a distinct history', async () => {
  const { call, mock } = await connect({ ...env, ARENA_IMPORT_AUDIT: '1' })
  const count = (workout_count: unknown) => Response.json({ workout_count })
  const page = (index: number, id: string) => Response.json({
    page: index, page_count: 2, workouts: [{ ...workout, id }],
  })
  async function step(...responses: Response[]) {
    db.exec('UPDATE connections SET checked_at=0')
    for (const response of responses) mock.mockResolvedValueOnce(response)
    return (await (await call('sync')).json()).status
  }
  expect(await step(count('2'))).toBe('retry')
  expect(await step(count(2), page(1, 'a'))).toBe('more')
  expect(mock.mock.calls[2]?.[0]).toBe('https://api.hevyapp.com/v1/workouts/count')
  expect(await step(page(2, 'b'), page(1,'a'),count(3))).toBe('retry')
  expect(await step(count(2), page(1, 'a'))).toBe('more')
  expect(await step(page(2, 'a'), page(1,'a'),count(2))).toBe('retry')
  expect(await (await call('session')).json()).toMatchObject({ page: 1, total: 0, portrait: null })
  expect(await step(count(2), page(1, 'a'))).toBe('more')
  expect(await step(page(2, 'b'), page(1,'a'),count(2))).toBe('complete')
  expect(await (await call('session')).json()).toMatchObject({ page: 0, total: 2, reconcile_due: 1 })
  expect(db.prepare('SELECT * FROM import_starts').all()).toHaveLength(0)
})

test.each(['replace','time','eligibility','order','pages'])('stable totals cannot hide %s at the previous history boundary',async kind=>{
  const {mock,call}=await connect({...env,ARENA_IMPORT_AUDIT:'1'})
  const count=()=>Response.json({workout_count:3})
  const first={...workout,id:'first',exercises:[]}
  const second={...workout,id:'second'}
  const head=(items:unknown[],pages=2)=>Response.json({page:1,page_count:pages,workouts:items})
  db.exec("INSERT INTO activity SELECT session,'previous',250,1 FROM connections")
  mock.mockResolvedValueOnce(count()).mockResolvedValueOnce(head([first,second]))
  expect(await (await call('sync')).json()).toMatchObject({status:'more'})
  db.exec('UPDATE connections SET checked_at=0')
  const changed=kind==='replace'?{...first,id:'new-first'}:
    kind==='time'?{...first,start_time:'2022-01-21T11:00:00Z'}:
    kind==='eligibility'?{...first,exercises:[{sets:[{type:'normal',reps:1}]}]}:first
  mock.mockResolvedValueOnce(Response.json({page:2,page_count:2,workouts:[{...workout,id:'tail'}]}))
    .mockImplementationOnce(async url=>String(url).endsWith('/count')?count():
      head(kind==='order'?[second,first]:[changed,second],kind==='pages'?3:2))
  expect(await (await call('sync')).json()).toMatchObject({status:'retry'})
  expect(db.prepare('SELECT page,checked_at>unixepoch() AS paused FROM connections').get()).toMatchObject({page:1,paused:1})
  expect(db.prepare('SELECT started FROM activity').all()).toEqual([{started:250}])
  expect(await (await call('session')).json()).toMatchObject({portrait:null,total:1})
})

test('three-page history checks the immediately preceding page and survives a throttled overlap read',async()=>{
  const {call,mock}=await connect({...env,ARENA_IMPORT_AUDIT:'1'})
  const count=()=>Response.json({workout_count:3})
  const page=(i:number,title='fixture')=>Response.json({page:i,page_count:3,workouts:[{...workout,id:'day'+i,title}]})
  async function step(...replies:Response[]){
    db.exec('UPDATE connections SET checked_at=0')
    for(const reply of replies)mock.mockResolvedValueOnce(reply)
    return (await (await call('sync')).json()).status
  }
  expect(await step(count(),page(1))).toBe('more')
  const first=db.prepare('SELECT boundary FROM import_audits').get()?.boundary
  expect(typeof first==='string'&&/^[a-f0-9]{64}$/.test(first)).toBe(true)
  expect(await step(page(2),page(1,'renamed'))).toBe('more')
  const second=db.prepare('SELECT boundary FROM import_audits').get()?.boundary
  expect(first===second).toBe(false)
  expect(await step(page(3),new Response(null,{status:429,headers:{'Retry-After':'1200'}}))).toBe('retry')
  expect(db.prepare('SELECT count(*) AS n FROM import_starts').get()?.n).toBe(2)
  expect(db.prepare('SELECT boundary FROM import_audits').get()?.boundary===second).toBe(true)
  expect(db.prepare('SELECT page,checked_at>unixepoch()+1150 AS waiting FROM connections').get())
    .toMatchObject({page:3,waiting:1})
  expect(await step(page(3),page(2),count())).toBe('complete')
  const reads=mock.mock.calls.slice(1).map(([url])=>new URL(url).searchParams.get('page')??'count')
  expect(reads).toEqual(['count','1','2','1','3','2','3','2','count'])
  expect(await (await call('session')).json()).toMatchObject({total:3,page:0,portrait:null})
  expect(db.prepare('SELECT * FROM import_audits').all()).toHaveLength(0)
})

test('a resumed pre-digest import restarts locally before making another list request',async()=>{
  const {call,mock}=await connect({...env,ARENA_IMPORT_AUDIT:'1'})
  db.exec(`UPDATE connections SET checked_at=0,page=2;
    INSERT INTO import_audits(session,expected) SELECT session,2 FROM connections`)
  expect(await (await call('sync')).json()).toMatchObject({status:'more'})
  expect(mock.mock.calls.length).toBe(1)
  expect(db.prepare('SELECT page FROM connections').get()?.page).toBe(1)
})

test.each(['repeat','inside','overlap','earlier'])('restart on a non-final %s duplicate before an extra provider read',async kind=>{
  const {mock,call}=await connect({...env,ARENA_IMPORT_AUDIT:'1'})
  const count=()=>Response.json({workout_count:8})
  const page=(i:number,...ids:string[])=>Response.json({page:i,page_count:4,workouts:ids.map(id=>({...workout,id}))})
  async function step(...replies:Response[]){
    db.exec('UPDATE connections SET checked_at=0')
    for(const reply of replies)mock.mockResolvedValueOnce(reply)
    return (await (await call('sync')).json()).status
  }
  db.exec("INSERT INTO activity SELECT session,'previous',250,1 FROM connections")
  expect(await step(count(),page(1,'first','second'))).toBe('more')
  if(kind==='earlier')expect(await step(page(2,'third'),page(1,'first','second'))).toBe('more')
  const before=mock.mock.calls.length
  const repeated=kind==='repeat'?page(2,'first','second'):kind==='inside'?page(2,'third','third'):
    kind==='earlier'?page(3,'fourth','first'):page(2,'second','third')
  expect(await step(repeated)).toBe('retry')
  expect(mock.mock.calls.length-before).toBe(1)
  expect(db.prepare('SELECT page,checked_at>unixepoch()+590 AS paused FROM connections').get())
    .toMatchObject({page:1,paused:1})
  expect(db.prepare('SELECT started FROM activity').all()).toEqual([{started:250}])
  expect(await (await call('session')).json()).toMatchObject({total:1,portrait:null})
  const requests=mock.mock.calls.length
  await maintain(env)
  expect(mock.mock.calls.length).toBe(requests)
  expect(await step(Response.json({workout_count:1}),Response.json({page:1,page_count:1,workouts:[workout]}),
    Response.json({workout_count:1}))).toBe('complete')
  expect(db.prepare('SELECT * FROM import_starts').all()).toHaveLength(0)
  expect(await (await call('session')).json()).toMatchObject({page:0,total:1,portrait:null})
})

test('a provider repeating full pages without page totals stops at the second request',async()=>{
  const {mock,call}=await connect({...env,ARENA_IMPORT_AUDIT:'1'})
  const full=()=>Response.json({workouts:Array.from({length:5},(_,i)=>({...workout,id:'day'+i}))})
  mock.mockResolvedValueOnce(Response.json({workout_count:12})).mockResolvedValueOnce(full())
  expect(await (await call('sync')).json()).toMatchObject({status:'more'})
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(full())
  expect(await (await call('sync')).json()).toMatchObject({status:'retry'})
  expect(mock.mock.calls.length).toBe(4)
  expect(await (await call('session')).json()).toMatchObject({page:1,total:0,portrait:null})
  expect(db.prepare('SELECT count(*) AS stored FROM import_starts').get()?.stored).toBe(5)
})

test('a duplicate on the opening audited page never creates a staging checkpoint',async()=>{
  const {mock,call}=await connect({...env,ARENA_IMPORT_AUDIT:'1'})
  mock.mockResolvedValueOnce(Response.json({workout_count:7}))
    .mockResolvedValueOnce(Response.json({page:1,page_count:2,workouts:[workout,workout]}))
  expect(await (await call('sync')).json()).toMatchObject({status:'retry'})
  expect(db.prepare('SELECT * FROM import_audits').all()).toHaveLength(0)
  expect(db.prepare('SELECT * FROM import_starts').all()).toHaveLength(0)
  expect(await (await call('session')).json()).toMatchObject({page:1,total:0,portrait:null})
})

test('a shrinking final page restarts the audited import without publishing an incomplete replacement',async()=>{
  const {call,mock}=await connect({...env,ARENA_IMPORT_AUDIT:'1'})
  mock.mockResolvedValueOnce(Response.json({workout_count:6}))
    .mockResolvedValueOnce(Response.json({page:1,page_count:2,workouts:[workout]}))
  await call('sync')
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(Response.json({page:2,page_count:1,workouts:[]}))
  expect(await (await call('sync')).json()).toEqual({status:'retry'})
  expect(await (await call('session')).json()).toMatchObject({page:1,portrait:null})
})

test('enabling audits mid-import restarts before counting and supports an empty account', async () => {
  const { call, mock } = await connect({ ...env, ARENA_IMPORT_AUDIT: '1' })
  db.exec('UPDATE connections SET checked_at=0,page=2')
  expect(await (await call('sync')).json()).toEqual({ status: 'more' })
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(Response.json({ workout_count: 0 }))
    .mockResolvedValueOnce(Response.json({ workouts: [], page_count: 0, page: 1 }))
    .mockResolvedValueOnce(Response.json({ workout_count: 0 }))
  expect(await (await call('sync')).json()).toEqual({ status: 'complete' })
  expect(await (await call('session')).json()).toMatchObject({ page: 0, total: 0, portrait: null })
})

test.each(['off','back on'])('switching count checks %s mid-import never publishes a mixed snapshot',async mode=>{
  const bindings={...env,ARENA_IMPORT_AUDIT:'1'}
  const {mock,call}=await connect(bindings)
  const count=()=>Response.json({workout_count:2})
  const page=(n:number,id:string)=>Response.json({page:n,page_count:2,workouts:[{...workout,id}]})
  async function step(...replies:Response[]){
    db.exec('UPDATE connections SET checked_at=0')
    for(const reply of replies)mock.mockResolvedValueOnce(reply)
    return (await (await call('sync')).json()).status
  }
  db.exec("INSERT INTO activity SELECT session,'prior',555,1 FROM connections")
  expect(await step(count(),page(1,'discarded'))).toBe('more')
  bindings.ARENA_IMPORT_AUDIT='0'
  const before=mock.mock.calls.length
  expect(await step()).toBe('more')
  expect(mock.mock.calls.length).toBe(before)
  expect(await (await call('session')).json()).toMatchObject({page:1,total:1,portrait:null})
  expect(await step(page(1,'replacement'))).toBe('more')
  expect(db.prepare('SELECT started FROM activity').all()).toEqual([{started:555}])
  if(mode==='back on'){
    bindings.ARENA_IMPORT_AUDIT='1'
    expect(await step()).toBe('more')
    expect(await step(count(),page(1,'stable'))).toBe('more')
  }
  expect(await step(page(2,'tail'),...(mode==='back on'?[page(1,'stable'),count()]:[]))).toBe('complete')
  expect(await (await call('session')).json()).toMatchObject({page:0,total:2,portrait:null,reconcile_due:1})
  expect(db.prepare('SELECT * FROM import_audits').all()).toHaveLength(0)
  expect(db.prepare('SELECT * FROM import_starts').all()).toHaveLength(0)
  expect(mock.mock.calls.length-before).toBe(mode==='back on'?6:2)
})

test('disconnect erases an interrupted count audit', async () => {
  const { mock, call } = await connect({ ...env, ARENA_IMPORT_AUDIT: '1' })
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(Response.json({ workout_count: 6 }))
    .mockResolvedValueOnce(Response.json({ page: 1, page_count: 2, workouts: [workout] }))
  await call('sync')
  expect(db.prepare('SELECT count(*) AS n FROM import_starts').get()).toMatchObject({ n: 1 })
  await call('disconnect')
  expect(db.prepare('SELECT * FROM import_starts').all()).toHaveLength(0)
  expect(db.prepare('SELECT * FROM import_audits').all()).toHaveLength(0)
})

test('invalid history metadata preserves the pending page until a valid retry', async () => {
  const { call, mock } = await connect()
  async function sync(page: number, page_count: unknown, workouts: unknown[]) {
    db.exec('UPDATE connections SET checked_at=0')
    mock.mockResolvedValueOnce(Response.json({ page, page_count, workouts }))
    return (await call('sync')).json()
  }
  expect(await sync(1, 2, [])).toEqual({ status: 'retry' })
  expect(await sync(1, 0, [workout])).toEqual({ status: 'retry' })
  expect(await sync(1, '2', [workout])).toEqual({ status: 'retry' })
  expect(await sync(1, 2, [workout])).toEqual({ status: 'more' })
  expect(await sync(2, 1, [workout])).toEqual({ status: 'retry' })
  expect(await sync(2, 2, [])).toEqual({ status: 'retry' })
  expect(await (await call('session')).json()).toMatchObject({ page: 2, total: 1 })
  expect(await sync(2, 2, [{ ...workout, id: 'another' }])).toEqual({ status: 'complete' })
  expect(await (await call('session')).json()).toMatchObject({ page: 0, total: 2 })
})

test.each([0, 1])('empty history can finish with page count %i', async page_count => {
  const { call, mock } = await connect()
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(Response.json({ page: 1, page_count, workouts: [] }))
  expect(await (await call('sync')).json()).toEqual({ status: 'complete' })
})

test.each([false,true])('a late import page cannot publish over its replacement (audit %s)',async audit=>{
  const {call,mock}=await connect({...env,ARENA_IMPORT_AUDIT:audit?'1':'0'})
  if(audit)mock.mockResolvedValueOnce(Response.json({workout_count:1}))
  mock.mockImplementationOnce(async()=>{
    db.exec("UPDATE connections SET busy_until=unixepoch()+170; INSERT INTO activity SELECT session,'newer',1234,1 FROM connections")
    return Response.json({page:1,page_count:1,workouts:[workout]})
  })
  if(audit)mock.mockResolvedValueOnce(Response.json({workout_count:1}))
  expect(await (await call('sync')).json()).toMatchObject({status:'retry'})
  expect(db.prepare('SELECT workout FROM activity').all()).toEqual([{workout:'newer'}])
  expect(db.prepare('SELECT page,busy_until>unixepoch() AS held FROM connections').get()).toMatchObject({page:1,held:1})
  expect(db.prepare('SELECT * FROM import_audits').all()).toHaveLength(0)
})

test('a handoff between the audit count and publication preserves the new owner snapshot and staging',async()=>{
  const {call,mock}=await connect({...env,ARENA_IMPORT_AUDIT:'1'})
  mock.mockResolvedValueOnce(Response.json({workout_count:1}))
    .mockResolvedValueOnce(Response.json({page:1,page_count:1,workouts:[workout]}))
    .mockResolvedValueOnce(Response.json({workout_count:1}))
  const prepare=env.DB.prepare.bind(env.DB)
  let handedOff=false
  const spy=vi.spyOn(env.DB,'prepare').mockImplementation(sql=>{
    if(!handedOff&&sql.startsWith('DELETE FROM activity WHERE session=')){
      handedOff=true
      db.exec(`UPDATE connections SET busy_until=unixepoch()+170, page=2;
        INSERT INTO activity SELECT session,'winner',1234,1 FROM connections;
        UPDATE import_starts SET started=777`)
    }
    return prepare(sql)
  })
  try{
    expect(await (await call('sync')).json()).toMatchObject({status:'retry'})
    expect(handedOff).toBe(true)
    expect(db.prepare('SELECT workout FROM activity').all()).toEqual([{workout:'winner'}])
    expect(db.prepare('SELECT started FROM import_starts').all()).toEqual([{started:777}])
    expect(db.prepare('SELECT page FROM connections').get()?.page).toBe(2)
  }finally{spy.mockRestore()}
})

test('a failed audited publication restores the old history, final page and staged audit',async()=>{
  const {call,mock}=await connect({...env,ARENA_IMPORT_AUDIT:'1'})
  db.exec(`INSERT INTO activity SELECT session,'previous',1000,1 FROM connections;
    CREATE TRIGGER reject_snapshot BEFORE INSERT ON activity BEGIN SELECT RAISE(ABORT,'fixture'); END`)
  const snapshot=()=>{
    mock.mockResolvedValueOnce(Response.json({workout_count:1}))
      .mockResolvedValueOnce(Response.json({page:1,page_count:1,workouts:[workout]}))
      .mockResolvedValueOnce(Response.json({workout_count:1}))
  }
  snapshot()
  try{
    expect(await (await call('sync')).json()).toMatchObject({status:'retry'})
    expect(db.prepare('SELECT workout FROM activity').all()).toEqual([{workout:'previous'}])
    expect(db.prepare('SELECT page FROM connections').get()?.page).toBe(1)
    expect(db.prepare('SELECT count(*) AS n FROM import_starts').get()?.n).toBe(1)
  }finally{db.exec('DROP TRIGGER reject_snapshot')}
  db.exec('UPDATE connections SET checked_at=0')
  snapshot()
  expect(await (await call('sync')).json()).toMatchObject({status:'complete'})
  expect(db.prepare('SELECT * FROM import_starts').all()).toHaveLength(0)
  expect(db.prepare("SELECT count(*) AS n FROM activity WHERE workout='previous'").get()?.n).toBe(0)
  expect(await (await call('session')).json()).toMatchObject({page:0,total:1,portrait:null})
})

test('in-flight page cannot restore deleted activity', async () => {
  const { call, mock } = await connect()
  mock.mockImplementationOnce(async () => {
    await call('disconnect')
    return Response.json({ workouts: [workout] })
  })
  await call('sync')
  expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(0)
})

test('one refresh under contention and a new pair for the next renewal', async () => {
  const { call, mock } = await connect()
  db.exec('UPDATE connections SET refresh_at=0')
  mock.mockResolvedValueOnce(Response.json({ ...grant, access_token: 'new', refresh_token: 'next' }))
    .mockResolvedValueOnce(Response.json({ workouts: [] }))
  await Promise.all([call('sync'), call('sync')])
  expect(mock).toHaveBeenCalledTimes(3)
  expect(mock.mock.calls[2]?.[1].headers.Authorization).toBe('Bearer new')
  db.exec('UPDATE connections SET checked_at=0,refresh_at=0')
  mock.mockResolvedValueOnce(new Response(null, { status: 400 }))
  await maintain(env)
  expect(mock.mock.calls[3]?.[1].body).toContain('refresh_token=next')
  expect(db.prepare('SELECT * FROM connections').all()).toHaveLength(0)
})

test.each(['different-user', '', null, 0])('a conflicting refresh identity ends access before any workout read (%s)', async id => {
  const { call, mock } = await connect(localEnv)
  db.exec(`UPDATE connections SET refresh_at=0,checked_at=0;
    INSERT INTO private_profiles(account,language,guidance) SELECT account,'en',1 FROM connections`)
  mock.mockResolvedValueOnce(Response.json({ ...grant, user_id:id, refresh_token:'updated' }))
  expect(await (await call('sync')).json()).toEqual({ status:'ended' })
  expect(mock).toHaveBeenCalledTimes(2)
  expect(await (await call('session')).json()).toEqual({ connected:false })
  expect(db.prepare('SELECT * FROM private_profiles').all()).toHaveLength(0)
})

test('a rotation without optional identity stays bound to its original owner',async()=>{
  const {call,mock}=await connect()
  db.exec('UPDATE connections SET refresh_at=0,checked_at=0')
  mock.mockResolvedValueOnce(Response.json({ access_token:'new',refresh_token:'updated',expires_in:3600 }))
    .mockResolvedValueOnce(Response.json({ workouts:[] }))
  expect(await (await call('sync')).json()).toEqual({ status:'complete' })
  expect(db.prepare('SELECT account FROM connections').get()?.account)
    .toEqual(createHash('sha256').update('hevy:'+grant.user_id).digest('hex'))
})

test('a late renewal cannot overwrite a newer claim or use its rotated grant to read history',async()=>{
  const {mock,call}=await connect()
  db.exec('UPDATE connections SET refresh_at=0,checked_at=0')
  mock.mockImplementationOnce(async()=>{
    db.exec("UPDATE connections SET busy_until=unixepoch()+180,credentials='replacement'")
    return Response.json({...grant,refresh_token:'new-pair'})
  })
  expect(await (await call('sync')).json()).toEqual({status:'ended'})
  expect(mock).toHaveBeenCalledTimes(2)
  expect(db.prepare('SELECT credentials FROM connections').get()?.credentials==='replacement').toBe(true)
  expect(db.prepare('SELECT busy_until>unixepoch() AS held FROM connections').get()?.held).toBe(1)
})

test('an interrupted spent grant is inaccessible before scheduled cleanup and never replayed',async()=>{
  const {mock,call}=await connect()
  db.exec("UPDATE connections SET credentials='',checked_at=0,busy_until=0")
  expect(await (await call('session')).json()).toEqual({connected:false})
  expect(await (await call('sync')).json()).toEqual({status:'ended'})
  expect(mock).toHaveBeenCalledTimes(1)
  expect(db.prepare('SELECT * FROM connections').all()).toHaveLength(0)
})

test('expired connections and abandoned refreshes are purged', async () => {
  await connect()
  db.exec('UPDATE connections SET expires=0')
  await maintain(env)
  expect(db.prepare('SELECT * FROM connections').all()).toHaveLength(0)
  await connect()
  db.exec("UPDATE connections SET credentials=''")
  await maintain(env)
  expect(db.prepare('SELECT * FROM connections').all()).toHaveLength(0)
})

test('upstream failures are sanitized', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('private')))
  const finish = await begin()
  expect((await finish()).headers.get('location')).toBe('/#failed-token-network')
})

test.each([
  [400, 'invalid_grant', 'token-grant'],
  [401, 'invalid_client', 'token-client'],
  [403, 'private', 'token-403'],
  [200, 'private', 'token-format'],
] as const)('sanitizes token errors for status %i', async (status, error, expected) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error }, { status })))
  const finish = await begin()
  expect((await finish()).headers.get('location')).toBe('/#failed-' + expected)
})

test.each([401, 403, 429, 500, 200])('workout response %i handles revocation and retries', async status => {
  const { call, mock } = await connect()
  mock.mockResolvedValueOnce(new Response('private', { status }))
  const revoked = status === 401 || status === 403
  expect(await (await call('sync')).json()).toEqual({ status: revoked ? 'ended' : 'retry' })
  expect(await (await call('session')).json()).toMatchObject({ connected: !revoked })
})

const localOrigin = 'http://localhost:3000'
const localEnv: Bindings = { ...env, ARENA_LOCAL_PROFILES: '1' }
const settings = { action:'save', consent:true, language:'pt-PT', guidance:false }
async function localOwner(id: string) {
  const cookie = id.repeat(64)
  const session = createHash('sha256').update(cookie).digest('hex')
  db.prepare("INSERT INTO connections(account,session,credentials,refresh_at,expires) VALUES (?,?, 'sealed',0,unixepoch()+600)")
    .run(id, session)
  return (value: object, from = localOrigin, bindings = localEnv) => {
    const body = JSON.stringify(value)
    return app.request(localOrigin + '/api/auth/hevy/profile', {
      method:'POST', headers:{ Cookie:'local-session='+cookie, Origin:from,
        'Content-Type':'application/json','Content-Length':String(body.length) }, body,
    }, bindings)
  }
}

test('owner display validates earned stages and clears corrected choices on reconnection',async()=>{
  const a=await localOwner('a')
  const b=await localOwner('b')
  const outfit={action:'saveDisplay',consent:true,equipped:['rookie','debut','debut','','']}
  const load={action:'loadDisplay'}
  expect((await a(outfit)).status).toBe(403)
  await a(settings)
  await b(settings)
  expect((await a(outfit)).status).toBe(409)
  db.exec(`UPDATE connections SET page=0,events_since=unixepoch(),events_due=unixepoch()+600;
    INSERT INTO vault_limits(session,zone,minute,requests) SELECT session,'UTC',0,0 FROM connections;
    INSERT INTO activity SELECT session,'award',1600000000000,1 FROM connections WHERE account='a'`)
  expect((await a({...outfit,consent:false})).status).toBe(400)
  expect((await a({...outfit,equipped:['icon','','','','']})).status).toBe(400)
  expect((await a({...outfit,equipped:['rookie','','debut','debut','']})).status).toBe(400)
  expect((await a(outfit)).status).toBe(200)
  expect((await b(outfit)).status).toBe(400)
  expect((await b(load)).status).toBe(404)
  expect(await (await a(load)).json()).toMatchObject({equipped:outfit.equipped,corrected:false})
  db.exec('DELETE FROM activity')
  expect(await (await a(load)).json()).toMatchObject({equipped:['rookie','','','',''],corrected:true})
  expect((await a({action:'clearDisplay'})).status).toBe(204)
  expect((await a(load)).status).toBe(404)
})

test('preferences require a live owner, consent, local gate and a closed schema', async () => {
  const first = await localOwner('a')
  const second = await localOwner('b')
  expect((await first(settings, 'https://other.invalid')).status).toBe(403)
  expect((await first(settings, localOrigin, env)).status).toBe(404)
  expect((await first({ ...settings, account:'b' })).status).toBe(400)
  expect((await first({ ...settings, language:'pt' })).status).toBe(400)
  for(const language of ['pt-BR','es','fr','de','en']){
    expect((await first({...settings,language})).status).toBe(204)
    expect(await (await first({action:'read'})).json()).toMatchObject({language})
  }
  expect((await first({ ...settings, consent:false })).status).toBe(400)
  expect((await first(settings)).status).toBe(204)
  expect(await (await second({ action:'read' })).json()).toBeNull()
  await second({ action:'forget' })
  expect(await (await first({ action:'read' })).json()).toEqual({
    language:'pt-PT', guidance:false, until:expect.any(Number),
  })
  db.exec("UPDATE connections SET expires=0 WHERE account='a'")
  expect((await first(settings)).status).toBe(401)
  await maintain(localEnv)
  const next = await localOwner('a')
  const original = db.prepare('SELECT handle FROM private_profiles').get()
  expect((await next({ ...settings, language:'en' })).status).toBe(204)
  expect(db.prepare('SELECT handle FROM private_profiles').get()).toEqual(original)
  await next({ action:'forget' })
  expect(db.prepare('SELECT * FROM private_profiles').all()).toHaveLength(0)
})

test('disabling receipt saves preserves withdrawal, revocation and cleanup for existing owners', async () => {
  const a=await localOwner('a')
  const b=await localOwner('b')
  await a(settings)
  await b(settings)
  db.exec(`INSERT INTO retained_receipts(account,digest,award,tier,version,earned,issued,evidence,zone,connected)
    SELECT account,account,'fixture',0,1,1,unixepoch(),'[]','UTC',unixepoch() FROM connections`)
  const { erase } = await import('../worker/connection')
  await erase(env,createHash('sha256').update('a'.repeat(64)).digest('hex'))
  expect(db.prepare('SELECT account FROM retained_receipts').all()).toEqual([{account:'b'}])
  db.exec("UPDATE connections SET credentials='',busy_until=0")
  await maintain(env)
  expect(db.prepare('SELECT * FROM retained_receipts').all()).toHaveLength(0)
  expect(db.prepare('SELECT * FROM private_profiles').all()).toHaveLength(0)
})

test('erasure and profile retention cleanup are scoped to the correct account', async () => {
  const a = await localOwner('a')
  const b = await localOwner('b')
  await a(settings)
  await b(settings)
  const { erase } = await import('../worker/connection')
  await erase(env, createHash('sha256').update('a'.repeat(64)).digest('hex'))
  expect(db.prepare('SELECT account FROM private_profiles').all()).toEqual([{ account:'b' }])
  db.exec('UPDATE private_profiles SET retain_until=0')
  expect(await (await b({ action:'read' })).json()).toBeNull()
  await maintain(localEnv)
  expect(db.prepare('SELECT * FROM private_profiles').all()).toHaveLength(0)
})

test('reconnecting the same account expires the earlier browser', async () => {
  const first = await connect()
  const second = await connect()
  expect(await (await first.call('session')).json()).toEqual({ connected: false })
  await first.call('disconnect')
  expect(await (await second.call('session')).json()).toMatchObject({ connected: true })
})

const eventBody = JSON.stringify({ type: 'workout.created', userId: 'person', workoutId: workout.id }, null, 2)
const sign = (raw: string) => 'sha256=' + createHmac('sha256', env.HEVY_CLIENT_SECRET).update(raw).digest('hex')
async function deliver(raw = eventBody, signature = sign(raw)) {
  const tasks: Promise<unknown>[] = []
  const response = await app.request(origin + '/api/webhooks/hevy', {
    method: 'POST', headers: { 'Hevy-Signature': signature }, body: raw,
  }, env, { props: {}, waitUntil: (p: Promise<unknown>) => tasks.push(p), passThroughOnException() {} })
  await Promise.all(tasks)
  return response
}
const pending = () => db.prepare('SELECT * FROM workout_events').all()

test('webhook checks raw bytes before parsing, limits size and ignores unrelated events', async () => {
  const { mock } = await connect()
  expect((await deliver(eventBody, '')).status).toBe(401)
  expect((await deliver(eventBody + ' ', sign(eventBody))).status).toBe(401)
  expect((await deliver('bad json')).status).toBe(400)
  expect((await deliver('x'.repeat(4097))).status).toBe(413)
  expect((await deliver(eventBody.replace(workout.id, '../bad'))).status).toBe(400)
  expect((await deliver(eventBody.replace('person', 'other'))).status).toBe(200)
  expect((await deliver(eventBody.replace('created', 'unknown'))).status).toBe(200)
  expect(pending()).toHaveLength(0)
  expect(mock).toHaveBeenCalledTimes(1)
})

test('verified delivery fetches once and preserves the history cursor', async () => {
  const { mock, call } = await connect()
  mock.mockResolvedValueOnce(Response.json(workout))
  expect((await deliver()).status).toBe(200)
  expect((await deliver()).status).toBe(200)
  expect(mock).toHaveBeenCalledTimes(2)
  expect(mock.mock.calls[1]?.[0]).toBe('https://api.hevyapp.com/v1/workouts/' + workout.id)
  expect(mock.mock.calls[1]?.[1].headers.Authorization).toBe('Bearer private')
  expect(await (await call('session')).json()).toMatchObject({ page: 1, total: 1 })
  expect(pending()).toHaveLength(0)
})

test('queued deliveries survive failure and retry after history finishes', async () => {
  const { mock, call } = await connect()
  db.exec('UPDATE connections SET page=0')
  mock.mockResolvedValueOnce(new Response(null, { status: 503 }))
  expect((await deliver()).status).toBe(200)
  await deliver()
  expect(pending()).toHaveLength(1)
  expect(JSON.stringify(pending())).not.toContain(workout.id)
  db.exec('UPDATE workout_events SET due=0; UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(Response.json(workout))
  await maintain(env)
  expect(pending()).toHaveLength(0)
  expect(await (await call('session')).json()).toMatchObject({ page: 0, total: 1 })
})

test('mismatched workout is never saved and disconnect deletes queued data', async () => {
  const { mock, call } = await connect()
  mock.mockResolvedValueOnce(Response.json({ ...workout, id: 'another' }))
  await deliver()
  expect(await (await call('session')).json()).toMatchObject({ total: 0 })
  expect(pending()).toHaveLength(1)
  await call('disconnect')
  await deliver()
  expect(pending()).toHaveLength(0)
  expect(mock).toHaveBeenCalledTimes(2)
})

async function history() {
  const client = await connect()
  client.mock.mockResolvedValueOnce(Response.json({ workouts: [workout] }))
  await client.call('sync')
  db.exec('UPDATE connections SET checked_at=0')
  return client
}
const removed = { type: 'deleted', id: workout.id, deleted_at: '2026-10-13T10:00:00Z' }
const updated = { type: 'updated', workout }
const changes = (events: unknown[], page = 1, page_count = 1) => Response.json({ events, page, page_count })

test.each(['page','count','feed','parity','webhook'])('provider pause on %s is shared by scheduled and interactive reads',async source=>{
  const {call,mock}=await connect({...env,ARENA_IMPORT_AUDIT:['count','parity'].includes(source)?'1':'0'})
  if(source==='feed'||source==='parity')db.exec('UPDATE connections SET page=0,events_due=0')
  if(source==='parity')mock.mockResolvedValueOnce(changes([]))
  mock.mockResolvedValueOnce(new Response(null,{status:429,headers:{'Retry-After':'1800'}}))
  if(source==='webhook')await deliver()
  else await call('sync')
  const count=mock.mock.calls.length
  expect(count).toBe(source==='parity'?3:2)
  const owner=await (await call('session')).json()
  expect(owner.wait_seconds).toBeGreaterThan(1780)
  expect(owner.wait_seconds).toBeLessThanOrEqual(1801)
  expect(owner.portrait).toBeNull()
  await maintain(env)
  expect(await (await call('sync')).json()).toEqual({status:'retry'})
  expect(mock.mock.calls.length).toBe(count)
  expect(db.prepare('SELECT page,events_since FROM connections').get())
    .toMatchObject({page:source==='feed'||source==='parity'?0:1,events_since:0})
})

test.each([
  [429,'0',1],[429,'-200',600],[429,'1.2',600],[429,'invalid',600],
  [429,'9'.repeat(60),86400],[503,'33',33],
  [429,'Thu, 01 Jan 2026 00:01:30 GMT',90],[429,'Wed, 31 Dec 2025 23:59:59 GMT',600],
] as const)('bounded provider delay for %i and %s',async(status,hint,delay)=>{
  const {providerDelay}=await import('../worker/providerDelay')
  expect(providerDelay(new Response(null,{status,headers:{'Retry-After':hint,Date:'Thu, 01 Jan 2026 00:00:00 GMT'}}))).toBe(delay)
})

test('a short feed pause resumes on the same event page without spending extra calls',async()=>{
  const {mock,call}=await history()
  mock.mockResolvedValueOnce(changes([removed],1,2))
  await maintain(env)
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(new Response(null,{status:503,headers:{'Retry-After':'45'}}))
  await maintain(env)
  const state=db.prepare('SELECT checked_at,events_due,events_page,events_since,events_started FROM connections').get()!
  expect(state).toMatchObject({events_page:2,events_since:0})
  expect(state.events_started).toBeGreaterThan(0)
  expect(state.checked_at).toBe(state.events_due)
  expect(await (await call('session')).json()).toMatchObject({portrait:null,reconcile_due:1})
  db.exec('UPDATE connections SET checked_at=0,events_due=0')
  mock.mockResolvedValueOnce(changes([updated],2,2))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({total:0,reconcile_due:0})
})

test.each(['timeout','gateway','unavailable','server','request-timeout','count timeout','webhook timeout','feed timeout'])('transient read %s pauses further provider I/O and keeps its cursor',async source=>{
  const {mock,call}=await connect({...env,ARENA_IMPORT_AUDIT:source==='count timeout'?'1':'0'})
  const feed=source==='feed timeout'
  if(feed)db.exec('UPDATE connections SET page=0,events_due=0,events_page=2,events_started=100,events_since=40')
  if(source.includes('timeout')&&source!=='request-timeout')mock.mockRejectedValueOnce(new Error('synthetic timeout'))
  else mock.mockResolvedValueOnce(new Response(null,{status:source==='server'?500:source==='unavailable'?503:source==='gateway'?502:408}))
  if(source==='webhook timeout')await deliver()
  else expect(await (await call('sync')).json()).toEqual({status:'retry'})
  expect(db.prepare('SELECT checked_at-unixepoch() AS delay FROM connections').get()?.delay).toBeGreaterThan(50)
  expect(db.prepare('SELECT page,events_page,events_since FROM connections').get()).toMatchObject({
    page:feed?0:1,events_page:feed?2:1,events_since:feed?40:0
  })
  expect(await (await call('session')).json()).toMatchObject({portrait:null})
  expect(await (await call('sync')).json()).toEqual({status:'retry'})
  await maintain(env)
  expect(mock.mock.calls.length).toBe(2)
})

test.each(['truncated page','empty count','bad total','invalid start','broken feed','invalid event','truncated parity','invalid delivery'])('invalid payload: %s waits before retrying with unchanged evidence',async source=>{
  const {mock,call}=await connect({...env,ARENA_IMPORT_AUDIT:/count|total|parity/.test(source)?'1':'0'})
  const feed=/feed|event|parity/.test(source)
  if(feed)db.exec('UPDATE connections SET page=0,events_due=0,events_page=2,events_started=100,events_since=40')
  if(source==='truncated parity')mock.mockResolvedValueOnce(changes([updated],2,2))
  const partial={...workout,start_time:[workout.start_time]}
  const bad:Record<string,Response>={
    'empty count':new Response(null,{status:204}),
    'bad total':Response.json({workout_count:1.5}),
    'invalid start':Response.json({workouts:[workout,{...partial,id:'second'}]}),
    'invalid event':changes([removed,{type:'unexpected'}],2,2),
    'invalid delivery':Response.json(partial)
  }
  mock.mockResolvedValueOnce(bad[source]??new Response('{"events":['))
  if(source==='invalid delivery')await deliver()
  else expect((await (await call('sync')).json()).status).toBe('retry')
  expect(db.prepare('SELECT checked_at-unixepoch() AS delay FROM connections').get()?.delay).toBeGreaterThan(50)
  expect(db.prepare('SELECT page,events_page,events_since FROM connections').get()).toMatchObject({
    page:feed?0:1,events_page:feed?2:1,events_since:feed?40:0
  })
  expect(db.prepare('SELECT * FROM activity_changes').all()).toHaveLength(0)
  expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(0)
  expect(await (await call('session')).json()).toMatchObject({portrait:null})
  const requests=mock.mock.calls.length
  await maintain(env)
  expect(await (await call('sync')).json()).toEqual({status:'retry'})
  expect(mock.mock.calls.length).toBe(requests)
})

test('a malformed last page preserves staged history and a successful retry publishes it once',async()=>{
  const {mock,call}=await connect({...env,ARENA_IMPORT_AUDIT:'1'})
  mock.mockResolvedValueOnce(Response.json({workout_count:2}))
    .mockResolvedValueOnce(Response.json({page:1,page_count:2,workouts:[workout]}))
  expect(await (await call('sync')).json()).toMatchObject({status:'more'})
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(new Response('{"workouts":['))
  expect(await (await call('sync')).json()).toMatchObject({status:'retry'})
  expect(db.prepare('SELECT count(*) AS n FROM import_starts').get()?.n).toBe(1)
  expect(await (await call('session')).json()).toMatchObject({page:2,total:0,portrait:null})
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(Response.json({page:2,page_count:2,workouts:[{...workout,id:'second'}]}))
    .mockResolvedValueOnce(Response.json({page:1,page_count:2,workouts:[workout]}))
    .mockResolvedValueOnce(Response.json({workout_count:2}))
  expect(await (await call('sync')).json()).toMatchObject({status:'complete'})
  expect(await (await call('session')).json()).toMatchObject({page:0,total:2,portrait:null})
  expect(db.prepare('SELECT count(*) AS n FROM import_starts').get()?.n).toBe(0)
})

test('obsolete malformed JSON cannot delay a new session claim while the response body is being read',async()=>{
  const {mock,call}=await connect()
  const bad=Response.json({})
  vi.spyOn(bad,'json').mockImplementationOnce(async()=>{
    db.exec('UPDATE connections SET busy_until=unixepoch()+170,checked_at=0')
    throw new SyntaxError('synthetic')
  })
  mock.mockResolvedValueOnce(bad)
  expect(await (await call('sync')).json()).toMatchObject({status:'retry'})
  expect(db.prepare('SELECT checked_at,busy_until>unixepoch() AS active FROM connections').get())
    .toMatchObject({checked_at:0,active:1})
})

test('a late history rate limit cannot pause the next import owner',async()=>{
  const {mock,call}=await connect()
  mock.mockImplementationOnce(async()=>{
    db.exec('UPDATE connections SET busy_until=unixepoch()+170,checked_at=0')
    return new Response(null,{status:429,headers:{'Retry-After':'3600'}})
  })
  expect(await (await call('sync')).json()).toMatchObject({status:'retry'})
  expect(db.prepare('SELECT checked_at,page FROM connections').get()).toMatchObject({checked_at:0,page:1})
})

test('scheduled reconciliation removes a deleted workout and its queued retry exactly once', async () => {
  const { call, mock } = await history()
  db.exec("INSERT INTO workout_events(session,workout,encrypted_id,due) SELECT session,workout,'fixture',unixepoch()+600 FROM activity")
  mock.mockResolvedValueOnce(changes([removed]))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({ total: 0 })
  expect(pending()).toHaveLength(0)
  const url = new URL(mock.mock.calls[2]?.[0])
  expect(url.pathname).toBe('/v1/workouts/events')
  expect(url.searchParams.get('since')).toMatch(/Z$/)
  db.exec('UPDATE connections SET checked_at=0, events_due=0')
  mock.mockResolvedValueOnce(changes([removed]))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({ total: 0 })
})

test.each(['delete','edit'])('a signed creation read that loses its lease cannot override a feed %s',async kind=>{
  const {mock,call}=await connect()
  db.exec('UPDATE connections SET page=0,checked_at=0,events_due=0')
  const corrected={...workout,start_time:'2025-03-20T08:30:00Z'}
  mock.mockImplementationOnce(async()=>{
    // Simulate a suspended Worker resuming after another claimant finished replay.
    db.exec('UPDATE connections SET busy_until=0,checked_at=0')
    mock.mockResolvedValueOnce(changes([kind==='delete'?removed:{...updated,workout:corrected}]))
    await maintain(env)
    return Response.json(workout)
  })
  expect((await deliver()).status).toBe(200)
  expect(mock.mock.calls.length).toBe(3)
  expect(pending()).toHaveLength(0)
  expect(db.prepare('SELECT started FROM activity').all()).toEqual(
    kind==='delete'?[]:[{started:Date.parse(corrected.start_time)}])
  expect(await (await call('session')).json()).toMatchObject({total:kind==='delete'?0:1})
})

test.each([401,403,429,404])('a current delivery still handles provider response %i',async status=>{
  const {mock,call}=await connect()
  mock.mockResolvedValueOnce(new Response(null,{status}))
  expect((await deliver()).status).toBe(200)
  const ended=status===401||status===403
  expect(await (await call('session')).json()).toMatchObject({connected:!ended})
  expect(pending()).toHaveLength(ended?0:1)
  if(status===429)expect(db.prepare('SELECT checked_at>unixepoch() AS paused FROM connections').get()?.paused).toBe(1)
})

test.each([401,403,429,404])('stale webhook response %i leaves the replacement delivery and connection alone',async status=>{
  const {mock,call}=await connect()
  mock.mockImplementationOnce(async()=>{
    db.exec("UPDATE connections SET busy_until=unixepoch()+180,checked_at=0; UPDATE workout_events SET attempts=4")
    return new Response(null,{status})
  })
  expect((await deliver()).status).toBe(200)
  expect(pending()).toHaveLength(1)
  expect(await (await call('session')).json()).toMatchObject({connected:true})
  expect(db.prepare('SELECT checked_at,busy_until>unixepoch() AS busy FROM connections').get())
    .toMatchObject({checked_at:0,busy:1})
})

test('a late signed creation cannot restore a reconciled deletion or spend another provider request',async()=>{
  const {call,mock}=await history()
  mock.mockResolvedValueOnce(changes([removed]))
  await maintain(env)
  db.exec('UPDATE connections SET checked_at=0')
  const reads=mock.mock.calls.length
  expect((await deliver()).status).toBe(200)
  expect(pending()).toHaveLength(0)
  expect(mock.mock.calls.length).toBe(reads)
  expect(await (await call('session')).json()).toMatchObject({total:0})
  expect(db.prepare('SELECT count(*) AS n FROM deleted_starts').get()?.n).toBe(1)
  db.exec('UPDATE connections SET checked_at=0,events_due=0')
  mock.mockResolvedValueOnce(changes([updated]))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({total:1})
  expect(db.prepare('SELECT count(*) AS n FROM deleted_starts').get()?.n).toBe(0)
  db.exec('UPDATE connections SET checked_at=0,events_due=0')
  mock.mockResolvedValueOnce(changes([removed]))
  await maintain(env)
  await call('disconnect')
  expect(db.prepare('SELECT count(*) AS n FROM deleted_starts').get()?.n).toBe(0)
})

test.each(['moving deletion','repeated page','new edit','changed count'])('an audited feed restarts before applying a %s across the page boundary',async kind=>{
  const {mock,call}=await history()
  const audited={...env,ARENA_IMPORT_AUDIT:'1'}
  const corrected={...updated,workout:{...workout,start_time:'2025-11-01T10:00:00Z'}}
  async function step(...replies:Response[]){
    db.exec('UPDATE connections SET checked_at=0,events_due=0')
    for(const reply of replies)mock.mockResolvedValueOnce(reply)
    await maintain(audited)
  }
  await step(changes([removed],1,2))
  mock.mockResolvedValueOnce(changes(kind==='repeated page'?[removed]:[updated],2,2))
    .mockImplementationOnce(async url=>String(url).endsWith('/count')?Response.json({workout_count:0}):
      changes(kind==='new edit'?[corrected]:kind==='moving deletion'?[updated]:[removed],1,kind==='changed count'?3:2))
  db.exec('UPDATE connections SET checked_at=0')
  await maintain(audited)
  expect(db.prepare('SELECT events_page,events_since,events_started>0 AS pending FROM connections').get())
    .toMatchObject({events_page:1,events_since:0,pending:1})
  expect(db.prepare('SELECT * FROM activity_changes').all()).toHaveLength(0)
  expect(db.prepare('SELECT * FROM deleted_starts').all()).toHaveLength(0)
  expect(await (await call('session')).json()).toMatchObject({total:1,portrait:null,reconcile_due:1})
})

test('audited corrections stay pending until a throttled prior-page review resumes under the same window',async()=>{
  const {mock,call}=await history()
  const audited={...env,ARENA_IMPORT_AUDIT:'1'}
  async function step(...replies:Response[]){
    db.exec('UPDATE connections SET checked_at=0,events_due=0')
    for(const reply of replies)mock.mockResolvedValueOnce(reply)
    await maintain(audited)
  }
  await step(changes([removed],1,2))
  const old=db.prepare('SELECT events_boundary,events_started FROM connections').get()!
  expect(typeof old.events_boundary==='string'&&old.events_boundary.length===64).toBe(true)
  await step(changes([updated],2,2),new Response(null,{status:429,headers:{'Retry-After':'1200'}}))
  expect(db.prepare('SELECT events_boundary,events_started FROM connections').get()).toEqual(old)
  expect(db.prepare('SELECT events_page,checked_at>unixepoch()+1150 AS paused FROM connections').get())
    .toMatchObject({events_page:2,paused:1})
  expect(await (await call('session')).json()).toMatchObject({total:1,portrait:null})
  await step(changes([updated],2,2),changes([removed],1,2),Response.json({workout_count:0}))
  expect(await (await call('session')).json()).toMatchObject({total:0,reconcile_due:0})
  expect(db.prepare('SELECT events_boundary,events_since FROM connections').get())
    .toMatchObject({events_boundary:null,events_since:old.events_started})
  const queries=mock.mock.calls.slice(2).map(([url])=>new URL(url).searchParams)
  expect(queries.map(q=>q.get('page'))).toEqual(['1','2','1','2','1',null])
  expect(new Set(queries.slice(0,5).map(q=>q.get('since'))).size).toBe(1)
})

test.each(['enable','disable'])('changing the count gate (%s) discards provisional feed rows before further paging',async transition=>{
  const {mock,call}=await history()
  const audited={...env,ARENA_IMPORT_AUDIT:'1'}
  mock.mockResolvedValueOnce(changes([removed],1,3))
  await maintain(transition==='enable'?env:audited)
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(changes([updated],2,3))
  await maintain(transition==='enable'?audited:env)
  expect(db.prepare('SELECT events_page,events_boundary,events_since FROM connections').get())
    .toMatchObject({events_page:1,events_boundary:null,events_since:0})
  expect(db.prepare('SELECT * FROM activity_changes').all()).toHaveLength(0)
  expect(await (await call('session')).json()).toMatchObject({total:1,portrait:null})
})

test('incomplete pages stay private until retry and older events cannot resurrect a deletion', async () => {
  const { call, mock } = await history()
  mock.mockResolvedValueOnce(changes([removed], 1, 2))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({ total: 1 })
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(new Response(null, { status: 503 }))
  await maintain(env)
  expect(db.prepare('SELECT events_since,events_page FROM connections').get()).toMatchObject({ events_since: 0, events_page: 2 })
  db.exec('UPDATE connections SET checked_at=0,events_due=0')
  mock.mockResolvedValueOnce(changes([updated], 2, 2))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({ total: 0 })
  expect(db.prepare('SELECT * FROM activity_changes').all()).toHaveLength(0)
})

test('a queued webhook keeps the session unsettled until its scheduled retry', async () => {
  const { call } = await history()
  db.exec(`UPDATE connections SET events_since=unixepoch(),events_due=unixepoch()+600;
    INSERT INTO workout_events(session,workout,encrypted_id,due)
      SELECT session,'pending','fixture',unixepoch()+120 FROM connections`)
  const info = await (await call('session')).json()
  expect(info).toMatchObject({ reconcile_due: 1, portrait: null })
  expect(info.wait_seconds).toBeGreaterThan(110)
  expect(info.wait_seconds).toBeLessThanOrEqual(120)
  db.exec('UPDATE workout_events SET due=0')
  expect(await (await call('session')).json()).toMatchObject({ reconcile_due: 1, wait_seconds: 0 })
})

test('a failed first event read cannot present a settled portrait during backoff', async () => {
  const { call, mock } = await history()
  db.exec('UPDATE activity SET eligible=1')
  mock.mockRejectedValueOnce(new Error('timeout'))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({ reconcile_due: 1, portrait: null })
  db.exec('UPDATE connections SET checked_at=0')
  expect(await (await call('sync')).json()).toEqual({ status: 'retry' })
  expect(mock).toHaveBeenCalledTimes(3)
  db.exec('UPDATE connections SET checked_at=0, events_due=0')
  mock.mockResolvedValueOnce(changes([removed]))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({ reconcile_due: 0, portrait: [], total: 0 })
})

test('updates correct start times and recover missed workouts', async () => {
  const { mock, call } = await history()
  const changed = '2026-10-14T11:00:00Z'
  mock.mockResolvedValueOnce(changes([
    { type: 'updated', workout: { ...workout, start_time: changed } },
    { type: 'updated', workout: { ...workout, id: 'missed' } },
  ]))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({ total: 2 })
  expect(db.prepare('SELECT started FROM activity WHERE started=?').get(Date.parse(changed))).toBeTruthy()
})

test('malformed events and an empty stream never imply deletion', async () => {
  const { call, mock } = await history()
  mock.mockResolvedValueOnce(changes([removed, { type: 'unexpected' }]))
  await maintain(env)
  expect(db.prepare('SELECT events_since FROM connections').get()).toMatchObject({ events_since: 0 })
  db.exec('UPDATE connections SET checked_at=0,events_due=0')
  mock.mockResolvedValueOnce(changes([], 1, 0))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({ total: 1 })
})

test('the audited feed compares provider count after applying edits and recovers a missing event',async()=>{
  const {mock,call}=await history()
  const audited={...env,ARENA_IMPORT_AUDIT:'1'}
  const count=(workout_count:number)=>Response.json({workout_count})
  const original=db.prepare('SELECT events_since FROM connections').get()?.events_since
  mock.mockResolvedValueOnce(changes([removed])).mockResolvedValueOnce(count(2))
  await maintain(audited)
  expect(db.prepare('SELECT page,events_since FROM connections').get()).toMatchObject({page:1,events_since:original})
  expect(await (await call('session')).json()).toMatchObject({portrait:null,page:1})
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(count(2))
    .mockResolvedValueOnce(Response.json({page:1,page_count:1,workouts:[workout,{...workout,id:'missed'}]}))
    .mockResolvedValueOnce(count(2))
  await maintain(audited)
  expect(await (await call('session')).json()).toMatchObject({total:2,portrait:null})
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(changes([removed])).mockResolvedValueOnce(count(1))
  await maintain(audited)
  expect(await (await call('session')).json()).toMatchObject({total:1,reconcile_due:0,page:0})
  expect(db.prepare('SELECT events_since FROM connections').get()?.events_since).toBeGreaterThan(0)
})

test('an unreachable provider count cannot commit staged deletions or advance the watermark',async()=>{
  const {mock}=await history()
  mock.mockResolvedValueOnce(changes([removed])).mockResolvedValueOnce(new Response(null,{status:503}))
  await maintain({...env,ARENA_IMPORT_AUDIT:'1'})
  expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(1)
  expect(db.prepare('SELECT events_since,events_started FROM connections').get()).toMatchObject({
    events_since:0,events_started:expect.any(Number)
  })
})

test('only the final settled page of the change feed rechecks local receipt eligibility',async()=>{
  const {mock}=await history()
  db.exec(`UPDATE activity SET eligible=1;
    INSERT INTO vault_limits(session,zone,minute,requests) SELECT session,'UTC',0,0 FROM connections;
    INSERT INTO credentials(session,digest,award,tier,version,earned,evidence)
      SELECT session,'fixture','debut',0,1,1,'[1,1,1,true]' FROM connections`)
  const enabled={...env,ARENA_LOCAL_RETENTION:'1'}
  mock.mockResolvedValueOnce(changes([removed],1,2))
  await maintain(enabled)
  expect(db.prepare('SELECT status FROM credentials').get()).toMatchObject({status:'valid'})
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(changes([updated],2,2))
  await maintain(enabled)
  expect(db.prepare('SELECT status FROM credentials').get()).toMatchObject({status:'corrected'})
  expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(0)
})

test('disconnect during reconciliation cannot restore history', async () => {
  const { call, mock } = await history()
  mock.mockImplementationOnce(async () => {
    await call('disconnect')
    return changes([updated])
  })
  await maintain(env)
  expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(0)
  expect(db.prepare('SELECT * FROM activity_changes').all()).toHaveLength(0)
})

test('portrait spans pages without leaking IDs or combining different history revisions', async () => {
  const { call } = await connect()
  db.exec(`UPDATE connections SET page=0, events_since=unixepoch(), events_due=unixepoch()+600;
    WITH RECURSIVE seq(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM seq WHERE n<4097)
    INSERT INTO activity(session,workout,started,eligible)
      SELECT session,'internal-'||n,1600000000000+n,1 FROM connections,seq`)
  const result = await (await call('session')).json()
  expect(result.portrait).toHaveLength(4097)
  expect(result.portrait[0]).toBe(1600000000001)
  expect(result.portrait.at(-1)).toBe(1600000004097)
  expect(result).not.toHaveProperty('revision')
  expect(JSON.stringify(result)).not.toContain('internal-')
  const original = env.DB.prepare.bind(env.DB)
  const spy = vi.spyOn(env.DB, 'prepare').mockImplementation(sql => {
    if (sql.includes('SELECT workout,started FROM activity')) {
      db.exec("DELETE FROM activity WHERE workout='internal-1'")
    }
    return original(sql)
  })
  try {
    expect(await (await call('session')).json()).toMatchObject({ portrait: null })
  } finally {
    spy.mockRestore()
  }
})

test('reviewed pilot reports sync without releasing training evidence or gated operations',async()=>{
  const {call,visit,receipt}=await connect({...env,ARENA_SYNC_PILOT:'1',ARENA_WELCOME:'1',ARENA_PRIVATE_VAULT:'1'})
  db.exec(`UPDATE connections SET page=0,events_since=unixepoch(),events_due=unixepoch()+600;
    INSERT INTO activity SELECT session,'review',1600000000000,1 FROM connections`)
  const response=await (await visit()).json()
  expect(response).toMatchObject({pilot:true,connected:true,total:1,portrait:null,vault:false,preferences:false})
  expect(response.welcome).toBeUndefined()
  expect(response.medals).toBeUndefined()
  expect((await visit({action:'ack'})).status).toBe(404)
  expect((await receipt({action:'audit'})).status).toBe(404)
  expect((await call('logout')).status).toBe(404)
  expect((await call('disconnect')).status).toBe(204)
})

test('only a complete private portrait returns eligible starts and reconciles effort edits', async () => {
  const { call, mock, plain } = await connect()
  const record = (reps:number) => ({...workout,exercises:[{sets:[{type:'normal',reps}]}]})
  const portrait = async () => (await (await call('session')).json()).portrait
  expect(await portrait()).toBeNull()
  mock.mockResolvedValueOnce(Response.json({workouts:[record(3),{id:'empty',start_time:workout.start_time,exercises:[]}]}))
  await call('sync')
  expect(await portrait()).toBeNull()
  for (const reps of [3,0,2]) {
    db.exec('UPDATE connections SET checked_at=0, events_due=0')
    mock.mockResolvedValueOnce(Response.json({page:1,page_count:1,events:[{type:'updated',workout:record(reps)}]}))
    await call('sync')
    expect(await portrait()).toEqual(reps ? [Date.parse(workout.start_time)] : [])
  }
  expect(await (await plain()).json()).toMatchObject({portrait:null})
  db.exec('UPDATE activity SET eligible=NULL')
  expect(await portrait()).toBeNull()
  expect(await (await call('session')).json()).toMatchObject({unresolved:2})
  await call('disconnect')
  expect(await portrait()).toBeUndefined()
})

test('scheduled renewal leaves the change cursor due for a separate invocation', async () => {
  const { mock } = await history()
  db.exec('UPDATE connections SET refresh_at=0')
  mock.mockResolvedValueOnce(Response.json({ ...grant, access_token: 'fresh', refresh_token: 'rotated' }))
  await maintain(env)
  expect(mock).toHaveBeenCalledTimes(3)
  expect(db.prepare('SELECT events_due FROM connections').get()).toMatchObject({ events_due: 0 })
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(changes([removed]))
  await maintain(env)
  expect(mock.mock.calls[3]?.[1].headers.Authorization).toBe('Bearer fresh')
  expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(0)
})

test.each(['history','feed','webhook','renewal'])('a replacement claim during %s denial preserves its owner and preferences',async source=>{
  const {mock,call}=source==='feed'?await history():await connect()
  db.exec(`UPDATE connections SET checked_at=0;
    INSERT INTO private_profiles(account,language,guidance) SELECT account,'en',1 FROM connections;
    INSERT INTO retained_receipts(account,digest,award,tier,version,earned,issued,evidence,zone,connected)
      SELECT account,'fixture','award',0,1,1,1,'[]','UTC',1 FROM connections`)
  if(source==='renewal')db.exec('UPDATE connections SET refresh_at=0')
  mock.mockResolvedValueOnce(new Response(null,{status:401}))
  const batch=env.DB.batch.bind(env.DB)
  let replaced=false
  const spy=vi.spyOn(env.DB,'batch').mockImplementation(list=>{
    if(!replaced){
      replaced=true
      db.exec("UPDATE connections SET busy_until=unixepoch()+170,credentials='replacement'")
    }
    return batch(list)
  })
  try{
    if(source==='webhook')await deliver()
    else await call('sync')
    expect(replaced).toBe(true)
    expect(db.prepare('SELECT count(*) AS n FROM connections WHERE busy_until>unixepoch()').get()?.n).toBe(1)
    expect(db.prepare('SELECT count(*) AS n FROM private_profiles').get()?.n).toBe(1)
    expect(db.prepare('SELECT count(*) AS n FROM retained_receipts').get()?.n).toBe(1)
  }finally{spy.mockRestore()}
})

test.each([401,403])('event denial %i erases history, staged changes and retained settings even after opt-in closes', async status => {
  const { mock, call } = await history()
  db.exec("INSERT INTO private_profiles(account,language,guidance) SELECT account,'en',1 FROM connections")
  mock.mockResolvedValueOnce(changes([updated], 1, 2))
  await maintain(env)
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(new Response(null, { status }))
  await maintain(env)
  expect(db.prepare('SELECT * FROM private_profiles').all()).toHaveLength(0)
  expect(await (await call('session')).json()).toEqual({ connected: false })
  expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(0)
  expect(db.prepare('SELECT * FROM activity_changes').all()).toHaveLength(0)
})

test.each(['middle','final','count','rewind','denied','throttled'])('stale feed %s preserves the current change pass and committed history',async kind=>{
  const {mock,call}=await history()
  db.exec(`UPDATE connections SET events_since=100,events_started=120,events_page=2,events_due=0;
    INSERT INTO activity_changes SELECT session,'saved',500,1 FROM connections`)
  function takeOver(){
    db.exec('UPDATE connections SET busy_until=unixepoch()+170,checked_at=0,events_started=150,events_page=3,events_since=130')
  }
  mock.mockImplementationOnce(async()=>{
    if(kind!=='count')takeOver()
    if(kind==='rewind')return changes([],2,1)
    if(kind==='denied'||kind==='throttled')return new Response(null,{status:kind==='denied'?401:429})
    return changes([removed],2,kind==='middle'?3:2)
  })
  if(kind==='count')mock.mockImplementationOnce(async()=>{
    takeOver()
    return Response.json({workout_count:1})
  })
  await maintain({...env,ARENA_IMPORT_AUDIT:kind==='count'?'1':'0'})
  expect(db.prepare('SELECT events_since,events_started,events_page,checked_at FROM connections').get())
    .toMatchObject({events_since:130,events_started:150,events_page:3,checked_at:0})
  expect(db.prepare('SELECT workout FROM activity_changes').all()).toEqual([{workout:'saved'}])
  expect(db.prepare('SELECT * FROM deleted_starts').all()).toHaveLength(0)
  expect(await (await call('session')).json()).toMatchObject({total:1,portrait:null})
})

test.each([false,true])('the feed commit itself rejects a replaced lease after the last freshness check (audit %s)',async audit=>{
  const {mock,call}=await history()
  mock.mockResolvedValueOnce(changes([removed]))
  if(audit)mock.mockResolvedValueOnce(Response.json({workout_count:0}))
  const batch=env.DB.batch.bind(env.DB)
  let changed=false
  const spy=vi.spyOn(env.DB,'batch').mockImplementation(statements=>{
    if(statements.length>4){
      changed=true
      db.exec(`UPDATE connections SET busy_until=unixepoch()+170,events_since=211,events_started=222,events_page=2;
        INSERT INTO activity_changes SELECT session,'replacement',200,1 FROM connections;
        INSERT INTO workout_events(session,workout,encrypted_id,due) SELECT session,workout,'fixture',unixepoch()+500 FROM activity`)
    }
    return batch(statements)
  })
  try{
    await maintain({...env,ARENA_IMPORT_AUDIT:audit?'1':'0'})
    expect(changed).toBe(true)
    expect(db.prepare('SELECT page,events_page,events_started,events_since FROM connections').get())
      .toMatchObject({page:0,events_page:2,events_started:222,events_since:211})
    expect(db.prepare('SELECT workout FROM activity_changes').all()).toEqual([{workout:'replacement'}])
    expect(db.prepare('SELECT * FROM deleted_starts').all()).toHaveLength(0)
    expect(pending()).toHaveLength(1)
    expect(await (await call('session')).json()).toMatchObject({total:1,portrait:null})
  }finally{spy.mockRestore()}
})

test('a shrinking event window restarts at the old watermark without applying a staged deletion',async()=>{
  const {mock,call}=await history()
  mock.mockResolvedValueOnce(changes([removed],1,2))
  await maintain(env)
  expect(db.prepare('SELECT * FROM activity_changes').all()).toHaveLength(1)
  db.exec('UPDATE connections SET checked_at=0')
  mock.mockResolvedValueOnce(changes([],2,1))
  await maintain(env)
  expect(db.prepare('SELECT * FROM activity_changes').all()).toHaveLength(0)
  expect(await (await call('session')).json()).toMatchObject({total:1,reconcile_due:1,portrait:null})
  expect(db.prepare('SELECT events_since,events_page FROM connections').get()).toMatchObject({events_since:0,events_page:1})
  db.exec('UPDATE connections SET events_due=0,checked_at=0')
  mock.mockResolvedValueOnce(changes([]))
  await maintain(env)
  expect(await (await call('session')).json()).toMatchObject({total:1,reconcile_due:0})
})

test('a failed final write rolls back the deletion and leaves the checkpoint unchanged', async () => {
  const { mock } = await history()
  db.exec("CREATE TRIGGER reject_update BEFORE UPDATE OF events_since ON connections BEGIN SELECT RAISE(ABORT, 'fixture'); END")
  try {
    mock.mockResolvedValueOnce(changes([removed]))
    await maintain(env)
    expect(db.prepare('SELECT events_since FROM connections').get()).toMatchObject({ events_since: 0 })
    expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(1)
  } finally { db.exec('DROP TRIGGER reject_update') }
})


test('private travel flow uses imported evidence for welcome, credentials, corrections and erasure',async()=>{
  const flags={...env,ARENA_WELCOME:'1',ARENA_PRIVATE_VAULT:'1'}
  const {mock,call,visit,receipt}=await connect(flags)
  const entry={...workout,start_time:'2022-01-03T08:30:00Z',exercises:[{sets:[{type:'normal',reps:8}]}]}
  const sync=async(response:Response)=>{
    db.exec('UPDATE connections SET checked_at=0')
    mock.mockResolvedValueOnce(response)
    expect((await (await call('sync')).json()).status).toBe('complete')
  }
  await sync(Response.json({workouts:[entry]}))
  expect((await (await visit()).json()).welcome).toBeUndefined()
  expect((await receipt({action:'audit'})).status).toBe(409)
  await sync(changes([]))
  const settled=await (await visit()).json()
  expect(settled.portrait).toEqual([Date.parse(entry.start_time)])
  const {version,guard,day,revision}=settled.welcome
  const first={action:'start',version,guard,day,revision}
  expect((await visit({...first,choice:{kind:'start',goal:7,objective:'pace'}})).status).toBe(400)
  expect((await visit({...first,choice:{kind:'start',goal:1,objective:'invented'}})).status).toBe(400)
  const plan={...first,choice:{kind:'start',goal:1,objective:'collect'}}
  expect((await visit(plan)).status).toBe(204)
  expect((await visit(plan)).status).toBe(409)
  expect((await (await visit()).json()).welcome.choices).toMatchObject({aim:{goal:1},objective:'collect'})
  const write={action:'choice',version:version+1,guard:(await (await visit()).json()).welcome.guard,day,revision}
  expect((await visit({...write,choice:{kind:'goal',goal:4}})).status).toBe(400)
  expect((await visit({...write,choice:{kind:'reaction',week:day+7,id:'applause'}})).status).toBe(400)
  expect((await visit({...write,choice:{kind:'discovery',code:'invented'}})).status).toBe(400)
  expect((await visit({...write,choice:{kind:'redeem',item:'emberFrame',cost:0}})).status).toBe(400)
  expect((await visit({...write,choice:{kind:'wearFrame',item:''}})).status).toBe(400)
  const choice={kind:'goal',goal:1}
  expect((await visit({...write,choice})).status).toBe(204)
  expect((await visit({...write,choice})).status).toBe(409)
  const restored=(await (await visit()).json()).welcome
  expect(restored.choices.aim.goal).toBe(1)
  const change=async(choice:object)=>{
    const state=(await (await visit()).json()).welcome
    return (await visit({...write,version:state.version,guard:state.guard,choice})).status
  }
  expect(await change({kind:'deadline',day:day+7})).toBe(400)
  expect(await change({kind:'deadline',day:restored.choices.aim.week+6})).toBe(204)
  expect(await change({kind:'reminders',enabled:true})).toBe(204)
  expect(await change({kind:'read',key:'forged'})).toBe(400)
  const priorWeek=restored.choices.aim.week-7
  db.prepare("UPDATE account_visits SET choices=json_set(choices,'$.aim.week',?)").run(priorWeek)
  const archive=(await (await visit()).json()).welcome.choices
  expect(archive.aim).toBeUndefined()
  expect(archive.goals[priorWeek]).toBe(1)
  expect((await visit({...write,version:restored.version,choice:{kind:'forgetGoals'}})).status).toBe(409)
  expect(await change({kind:'forgetGoals'})).toBe(204)
  expect((await (await visit()).json()).welcome.choices.goals).toEqual({})
  const issued=await receipt({action:'issue',id:'debut',consent:true})
  expect(issued.status).toBe(200)
  const {code}=await issued.json()
  const check=async()=> (await (await receipt({action:'verify',code})).json()).status
  expect(await check()).toBe('valid')
  expect((await receipt({action:'publish',code,consent:true})).status).toBe(404)
  db.exec('UPDATE connections SET events_due=0')
  await sync(changes([removed]))
  const correction=await (await visit()).json()
  expect(correction.portrait).toEqual([])
  expect(correction.welcome.changes).toMatchObject({recent:0,adjusted:true,xp:-100})
  expect(await check()).toBe('corrected')
  await call('disconnect')
  for(const name of ['account_visits','credentials','activity','vault_limits']){
    expect(db.prepare('SELECT count(*) AS n FROM '+name).get()?.n).toBe(0)
  }
})

test('settled history reuses one private view and invalidates on account evidence and acknowledgment',async()=>{
  const flags={...env,ARENA_WELCOME:'1'}
  const {visit}=await connect(flags)
  const settle=()=>db.exec('UPDATE connections SET page=0,events_since=unixepoch(),events_due=unixepoch()+600')
  settle()
  const first=await (await visit()).json()
  const check=(stamp:string,zone='UTC')=>visit(undefined,zone,stamp)
  expect(first.stamp).toMatch(/^[a-f0-9]{64}$/)
  expect((await check(first.stamp)).status).toBe(204)
  expect((await check(first.stamp,'Europe/Lisbon')).status).toBe(200)
  const {guard,day,revision,version}=first.welcome
  expect((await visit({action:'ack',guard,day,revision,version})).status).toBe(204)
  const next=await (await check(first.stamp)).json()
  expect(next.welcome.mode).toBe('home')
  expect((await check(next.stamp)).status).toBe(204)
  db.exec("INSERT INTO activity SELECT session,'changed',1600000000000,1 FROM connections")
  const edited=await (await check(next.stamp)).json()
  expect(edited.portrait).toEqual([1600000000000])
  db.exec("UPDATE activity SET started=1600000010000")
  const correction=await (await check(edited.stamp)).json()
  expect(correction.portrait).toEqual([1600000010000])
  db.exec('UPDATE connections SET events_due=0')
  expect((await (await check(correction.stamp)).json()).portrait).toBeNull()
  db.exec('UPDATE connections SET expires=0')
  expect(await (await check(correction.stamp)).json()).toEqual({connected:false})
})

test('welcome is settled, guarded across devices and erased on disconnect',async()=>{
  const flags={...env,ARENA_WELCOME:'1'}
  const {call,visit}=await connect(flags)
  expect((await (await visit()).json()).welcome).toBeUndefined()
  const settle=()=>db.exec('UPDATE connections SET page=0,events_since=unixepoch(),events_due=unixepoch()+600')
  settle()
  const read=async()=> (await (await visit()).json()).welcome
  const ack=({version,revision,day,guard}:Awaited<ReturnType<typeof read>>)=>({version,revision,day,guard,action:'ack'})
  const first=await read()
  expect(first.mode).toBe('first')
  expect((await visit(ack(first))).status).toBe(204)
  expect((await visit(ack(first))).status).toBe(409)
  expect((await read()).mode).toBe('home')
  db.exec("INSERT INTO activity SELECT session,'old',1600000000000,1 FROM connections")
  const backfill=await read()
  expect(backfill.changes).toMatchObject({recent:0,adjusted:true,xp:100})
  db.exec('DELETE FROM activity')
  expect((await visit(ack(backfill))).status).toBe(409)
  expect((await call('logout')).status).toBe(204)
  expect((await (await visit()).json()).connected).toBe(false)
  const other=await connect(flags)
  settle()
  const abroad=await (await other.visit(undefined,'Pacific/Auckland')).json()
  expect(abroad.zone).toBe('UTC')
  const current=abroad.welcome
  expect(current.mode).toBe('home')
  expect((await other.visit({...ack(current),guard:first.guard})).status).toBe(409)
  expect((await other.visit({...ack(current),action:'settings',summary:false,welcome:true,celebrate:false})).status).toBe(204)
  expect((await other.visit({...ack(current),action:'settings',summary:false,welcome:true,celebrate:false})).status).toBe(409)
  const corrected=(await (await other.visit()).json()).welcome
  expect((await other.visit(ack(corrected),'Pacific/Auckland')).status).toBe(204)
  db.exec("UPDATE account_visits SET acknowledged=(unixepoch()-86400)*1000; INSERT INTO activity SELECT session,'new',(unixepoch()-3600)*1000,1 FROM connections")
  const recent=(await (await other.visit()).json()).welcome
  expect(recent.changes).toMatchObject({recent:1,adjusted:false,xp:100})
  db.exec('UPDATE account_visits SET acknowledged=1500000000000')
  expect((await other.visit(ack(recent))).status).toBe(409)
  const resumed=(await (await other.visit()).json()).welcome
  expect(resumed).toMatchObject({mode:'return',restored:1})
  expect(resumed.changes).toBeUndefined()
  expect((await other.visit(ack(resumed))).status).toBe(204)
  db.exec("DELETE FROM activity; UPDATE account_visits SET snapshot=NULL")
  expect((await (await other.visit()).json()).welcome.mode).toBe('home')
  db.exec("UPDATE account_visits SET acknowledged=1500000000000; INSERT INTO activity SELECT session,'new',1600000000000,1 FROM connections")
  const change=(await (await other.visit()).json()).welcome
  expect(change.restored).toBe(1)
  expect(change.settings).toEqual({welcome:true,summary:false,celebrate:false})
  expect((await other.visit({...ack(change),action:'mute'})).status).toBe(204)
  await other.call('disconnect')
  expect(db.prepare('SELECT * FROM account_visits').get()).toBeUndefined()
})


test('local inbox read markers are owner bound, stale-safe and erased with the social account',async()=>{
  const host='http://localhost:8787'
  const send=(fields:object,cookie='')=>app.request(host+'/api/social',{method:'POST',
    headers:{Origin:host,'X-Arena-Social':'1','Content-Type':'application/json',Cookie:cookie},
    body:JSON.stringify(fields)},env)
  const signup=async(name:string)=>{
    const response=await send({action:'create',name})
    expect(response.status).toBe(200)
    const cookie=response.headers.get('Set-Cookie')!.split(';')[0]!
    return (action:string,fields:object={})=>send({action,...fields},cookie)
  }
  const first=await signup('ember01'),second=await signup('river02')
  const home=await (await first('state')).json()
  const peer=await (await second('state')).json()
  expect((await first('readUpdates',{key:peer.notice.key})).status).toBe(409)
  expect((await first('readUpdates',{key:home.notice.key})).status).toBe(200)
  expect((await (await first('state')).json()).notice.read).toBe(true)
  expect((await (await second('state')).json()).notice.read).toBe(false)
  expect((await first('erase')).status).toBe(200)
  expect(db.prepare('SELECT * FROM social_marks WHERE owner=?').get(home.me.id)).toBeUndefined()
  await second('erase')
})

test('entry binds one invitation to the scope disclosed before OAuth',async()=>{
  const pilot={...env,ARENA_SYNC_PILOT:'1',ARENA_WELCOME:'1'}
  expect(await (await app.request(base+'/access',{},pilot)).json()).toEqual({pilot:true,welcome:false})
  db.prepare("INSERT INTO oauth_states VALUES (?,unixepoch()+60)").run('persist:'+createHash('sha256').update(ticket).digest('hex'))
  const submit=(scope:string)=>app.request(base+'/start',{method:'POST',headers:{Origin:origin,
    'Content-Type':'text/plain','X-Arena-Consent':scope},body:ticket},pilot)
  expect((await submit('portrait')).status).toBe(409)
  const start=await submit('sync')
  expect(start.status).toBe(200)
  const state=new URL((await start.json()).url).searchParams.get('state')
  const browser=start.headers.get('set-cookie')!.split(';')[0]!
  const mock=vi.fn()
  vi.stubGlobal('fetch',mock)
  const attempt=await app.request(base+'/callback?code=synthetic&state='+state,{headers:{Cookie:browser}},env)
  expect(attempt.headers.get('location')).toBe('/#failed')
  expect(mock).not.toHaveBeenCalled()
})

test('ten live accounts allow renewal and refuse an eleventh without replacing another session',async()=>{
  for(let i=0;i<10;i++)expect(await establish(env,{...grant,user_id:'test'+i},'session'+i)).toBe(true)
  expect(await establish(env,{...grant,user_id:'extra'},'more')).toBe('full')
  expect(await establish(env,{...grant,user_id:'test3'},'replacement')).toBe(true)
  expect(db.prepare('SELECT count(*) AS n FROM connections').get()?.n).toBe(10)
  db.exec('UPDATE connections SET expires=0 WHERE account=(SELECT account FROM connections LIMIT 1)')
  expect(await establish(env,{...grant,user_id:'extra'},'more')).toBe(true)
})
