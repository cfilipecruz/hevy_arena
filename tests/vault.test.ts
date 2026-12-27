import {setup,cookie,other,origin} from './privateFixture'
import {test,expect} from 'vitest'
import app from '../worker'
import {hash} from '../worker/identity'
import {evaluatePrivate} from '../worker/vault'
test('private progression restores on a new login and rejects stale versions and injected evidence',async()=>{
  const {db,profile,env}=await setup()
  expect((await profile()).status).toBe(204)
  expect((await profile({action:'enable',version:0},cookie,'https://unrelated.example')).status).toBe(403)
  const enabled=await profile({action:'enable',version:0})
  expect(enabled.status).toBe(200)
  const initial=await enabled.json()
  const start=initial.evidence.archive.at(-1).id
  expect(start).toBeGreaterThan(0)
  const set=(field:string,value:unknown,version=initial.version)=>profile({action:'set',field,value,version})
  expect((await set('pin','stamp')).status).toBe(403)
  expect((await set('theme','ice')).status).toBe(403)
  expect((await set('showcase',['icon','','',''])).status).toBe(403)
  expect((await set('xp',500)).status).toBe(400)
  const week=Date.UTC(2019,11,30)/86400000
  const won=await profile({action:'set',field:'challenge',objective:'attendance',start:week,goal:1,version:initial.version})
  expect(won.status).toBe(200)
  expect((await won.json()).evidence.completed[0]).toMatchObject({count:1,completed:week+2})
  expect((await set('pin','stamp',initial.version+1)).status).toBe(200)
  expect((await set('pin','none',initial.version+1)).status).toBe(409)
  expect((await set('seen','weeklyCard',initial.version+2)).status).toBe(200)
  expect((await profile({},other)).status).toBe(204)
  const old=await hash(cookie)
  const next=await hash('3'.repeat(64))
  const generation=db.prepare('SELECT generation FROM connections WHERE session=?').get(old)!.generation
  const quit=await app.request(origin+'/api/auth/hevy/logout',{method:'POST',headers:{Origin:origin,Cookie:'local-session='+cookie}},env)
  expect(quit.status).toBe(204)
  expect((await profile()).status).toBe(400)
  db.prepare(`INSERT INTO connections(account,session,credentials,expires,page,events_since,events_due,refresh_at)
    VALUES (?,?, 'sealed',unixepoch()+80000,0,unixepoch(),unixepoch()+300,unixepoch()+500)`).run(cookie,next)
  db.prepare('INSERT INTO activity VALUES (?,?,?,1)').run(next,'new-record',Date.UTC(2020,0,1))
  const identity='3'.repeat(64)
  expect((await profile({generation},identity)).status).toBe(409)
  const restored=await (await profile({zone:'Europe/Lisbon'},identity)).json()
  expect(restored).toMatchObject({zone:'UTC',state:{pin:'stamp',seen:['weeklyCard']}})
  db.prepare('DELETE FROM activity WHERE session=?').run(next)
  const revised=await (await profile({},identity)).json()
  expect(revised.state.pin).toBe('none')
  expect(revised.evidence.completed[0].completed).toBeNull()
  db.prepare('DELETE FROM connections WHERE session=?').run(next)
  expect(db.prepare('SELECT count(*) AS n FROM private_progress').get()?.n).toBe(0)
})

test('interleaved workout edits, incomplete sync and production without release flag deny writes',async()=>{
  const {db,profile}=await setup(database=>database.exec('UPDATE activity SET started=started+1'))
  expect((await profile({action:'enable',version:0})).status).toBe(409)
  db.exec('UPDATE connections SET events_page=2')
  expect((await profile({action:'enable',version:0})).status).toBe(409)
  expect(db.prepare('SELECT count(*) AS n FROM private_progress').get()?.n).toBe(0)
})
test('a later event page holds private awards even with an empty staging table',async()=>{
  const {db,post,portrait}=await setup()
  db.exec('UPDATE connections SET events_page=2')
  expect((await portrait()).portrait).toBeNull()
  expect((await post()).status).toBe(409)
  db.exec('UPDATE connections SET events_page=1')
  expect((await post()).status).toBe(200)
})
test('portrait and vault include every page and replay eligibility corrections',async()=>{
  const {db,post,portrait}=await setup()
  const owner=await hash(cookie)
  db.prepare(`WITH RECURSIVE rows(i) AS (
    VALUES(1) UNION ALL SELECT i+1 FROM rows WHERE i<4095
  ) INSERT INTO activity SELECT ?, 'sample-'||i, ?+i, 1 FROM rows`).run(owner,Date.UTC(2020,0,1))
  const add=db.prepare('INSERT INTO activity VALUES (?,?,?,?)')
  add.run(owner,'warmup',Date.UTC(2020,0,2),0)
  expect((await portrait()).portrait).toHaveLength(4096)
  expect((await post()).status).toBe(200)
  add.run(owner,'extra',Date.UTC(2020,0,3),1)
  const full=await portrait()
  expect(full.total).toBe(4098)
  expect(full.portrait).toHaveLength(4097)
  expect(full.portrait).toContain(Date.UTC(2020,0,3))
  expect(full.portrait).toContain(Date.UTC(2020,0,1))
  const issue=await post({action:'issue',id:'debut',consent:true})
  expect(issue.status).toBe(200)
  const {code}=await issue.json()
  expect(await (await post({action:'verify',code})).json()).toMatchObject({status:'valid'})
  db.prepare("UPDATE activity SET eligible=0 WHERE session=? AND workout='extra'").run(owner)
  expect((await portrait()).portrait).toHaveLength(4096)
  expect((await post()).status).toBe(200)
})
test('an edit between pages rejects the mixed snapshot and the next read recovers',async()=>{
  let pages=0
  const {db,portrait,post}=await setup(database=>{
    if(++pages===1 || pages===3){
      database.exec("UPDATE activity SET started=started+1 WHERE workout='sample-1'")
    }
  })
  const owner=await hash(cookie)
  db.prepare(`WITH RECURSIVE rows(i) AS (
    VALUES(1) UNION ALL SELECT i+1 FROM rows WHERE i<512
  ) INSERT INTO activity SELECT ?, 'sample-'||i, ?+i, 1 FROM rows`).run(owner,Date.UTC(2020,0,1))
  expect((await portrait()).portrait).toBeNull()
  expect((await post()).status).toBe(409)
  expect((await portrait()).portrait).toHaveLength(513)
  expect((await post()).status).toBe(200)
})

test('a deletion during receipt lookup invalidates the award list',async()=>{
  const {post}=await setup(undefined,db=>db.exec('DELETE FROM activity'))
  expect((await post()).status).toBe(409)
})

test('twenty years of daily training preserve the first award and every start',async()=>{
  const {db,portrait,post}=await setup()
  const owner=await hash(cookie)
  const first=Date.UTC(2000,0,1)
  db.prepare(`WITH RECURSIVE rows(i) AS (
    VALUES(0) UNION ALL SELECT i+1 FROM rows WHERE i<7304
  ) INSERT INTO activity SELECT ?, 'day-'||i, ?+i*86400000, 1 FROM rows`).run(owner,first)
  const {portrait:times}=await portrait()
  expect(times.toSorted((a:number,b:number)=>a-b)).toEqual([
    ...Array.from({length:7305},(_,i)=>first+i*86400000),Date.UTC(2020,0,1)
  ])
  const {awards}=await (await post()).json()
  expect(awards).toContainEqual(expect.objectContaining({id:'debut',date:first/86400000}))
})

test('owner audit requires session, same origin, settled change feed and known eligibility',async()=>{
  const {db,post}=await setup()
  expect((await post({},'',origin)).status).toBe(401)
  expect((await post({},cookie,'https://example.org')).status).toBe(403)
  const prod='https://hevy-arena.fromfilipecruz.workers.dev'
  expect((await post({},cookie,prod,prod)).status).toBe(404)
  expect((await post({zone:'bad zone'})).status).toBe(400)
  const res=await post()
  expect(res.status).toBe(200)
  const text=await res.text()
  expect(text).not.toContain('local-record')
  expect(text).not.toContain('almanac')
  db.exec('UPDATE connections SET events_started=1')
  expect((await post()).status).toBe(409)
  db.exec('UPDATE connections SET events_started=0;UPDATE activity SET eligible=NULL')
  expect((await post()).status).toBe(409)
})
test('receipt is opt-in, private, idempotent and invalidated by corrected eligibility or erasure',async()=>{
  const {db,post}=await setup()
  const requested={action:'issue',id:'debut',consent:true}
  expect((await post({...requested,consent:false})).status).toBe(403)
  expect((await post({...requested,id:'almanac',earned:1})).status).toBe(403)
  const issue=await post(requested)
  expect(issue.status).toBe(200)
  const {code}=await issue.json()
  expect(code).toMatch(/^[a-f0-9]{64}$/)
  expect(JSON.stringify(db.prepare('SELECT * FROM credentials').get())).not.toContain(code)
  expect((await post(requested)).status).toBe(409)
  const verify={action:'verify',code}
  expect(await (await post(verify,other)).json()).toEqual({status:'unknown'})
  expect(await (await post(verify)).json()).toMatchObject({status:'valid',award:{id:'debut',version:1,days:1}})
  await post({action:'revoke',id:'debut'})
  expect(await (await post(verify)).json()).toEqual({status:'revoked'})
  const replacement=await (await post(requested)).json()
  db.exec('UPDATE activity SET eligible=0')
  expect(await (await post({action:'verify',code:replacement.code})).json()).toEqual({status:'corrected'})
  db.exec('DELETE FROM connections')
  expect(db.prepare('SELECT count(*) AS n FROM credentials').get()?.n).toBe(0)
  expect(db.prepare('SELECT count(*) AS n FROM vault_limits').get()?.n).toBe(0)
})
test('private checks share a session rate limit',async()=>{
  const {post}=await setup()
  for(let i=0;i<20;i++)expect((await post()).status).toBe(200)
  expect((await post()).status).toBe(429)
})
test('server is timezone aware, reveals only earned secrets and retracts them after deletion',()=>{
  const times=[Date.UTC(2020,0,1,7),Date.UTC(2020,0,8,19)]
  const ids=(starts:number[],zone:string)=>evaluatePrivate(starts,zone,Date.UTC(2026,1,1),false).map(a=>a.id)
  expect(ids(times,'UTC')).toContain('clock-swap')
  expect(ids(times,'Asia/Tokyo')).not.toContain('clock-swap')
  expect(ids(times.slice(1),'UTC')).not.toContain('clock-swap')
  const long=Array.from({length:6*9},(_,i)=>Date.UTC(2019+Math.floor(i/9),i%9,4))
  expect(ids(long,'UTC')).toContain('almanac')
  expect(ids(long.slice(1),'UTC')).not.toContain('almanac')
})
test('each stage has a distinct code and corrections only retract affected stages',async()=>{
  const {db,post}=await setup()
  const owner=await hash(cookie)
  const add=db.prepare('INSERT INTO activity VALUES (?,?,?,1)')
  for(let i=1;i<75;i++)add.run(owner,'day'+i,Date.UTC(2020,0,i+1,8))
  const issue=async(id:string)=>(await (await post({action:'issue',id,consent:true})).json()).code
  const verify=async(code:string)=>(await post({action:'verify',code})).json()
  const a=await issue('odometer-0'),b=await issue('odometer-1')
  expect(a).not.toEqual(b)
  expect(await verify(a)).toMatchObject({status:'valid',award:{tier:0,value:25,historical:true}})
  expect(await verify(b)).toMatchObject({status:'valid',award:{tier:1,value:75}})
  db.prepare('DELETE FROM activity WHERE session=? AND started=?').run(owner,Date.UTC(2020,0,75,8))
  expect(await verify(b)).toEqual({status:'corrected'})
  expect(await verify(a)).toMatchObject({status:'valid'})
})
