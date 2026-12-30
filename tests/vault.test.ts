import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {test,expect} from 'vitest'
import app from '../worker'
import {hash} from '../worker/identity'
import {evaluatePrivate,reviewReceipts} from '../worker/vault'
import type { Bindings } from '../worker/connection'
import {localCalendar} from '../src/trainingCalendar'


test('retention withdrawal works during sync after opt-ins close without touching another owner',async()=>{
  const {db,post,env}=await setup(true)
  const {code}=await (await post({action:'issue',id:'debut',consent:true})).json()
  await post({action:'retain',code,consent:true})
  const forget={action:'forgetCopy',code}
  expect(await (await post(forget,other)).json()).toEqual({status:'copyRemoved'})
  const count=()=>db.prepare('SELECT count(*) AS n FROM retained_receipts').get()?.n
  expect(count()).toBe(1)
  env.ARENA_LOCAL_RETENTION='0'
  db.exec('UPDATE connections SET events_due=0')
  expect((await post({...forget,code:'bad'})).status).toBe(400)
  expect(await (await post(forget)).json()).toEqual({status:'copyRemoved'})
  expect(count()).toBe(0)
  expect((await post(forget)).status).toBe(200)
  db.exec('UPDATE connections SET events_due=unixepoch()+300')
  const result=await (await post({action:'verify',code})).json()
  expect(result.status).toBe('valid')
  expect(result.until).toBeUndefined()
})

const origin='http://localhost:3000'
const cookie='1'.repeat(64),other='2'.repeat(64)
async function setup(retain=false,inspect=false){
  const db=new DatabaseSync(':memory:')
  for(const name of readdirSync('migrations').filter(k=>k.endsWith('.sql')).sort()){
    db.exec(readFileSync('migrations/'+name,'utf8'))
  }
  for(const identity of [cookie,other]){
    const session=await hash(identity)
    db.prepare(`INSERT INTO connections(account,session,credentials,expires,page,events_since,events_due,refresh_at)
      VALUES (?,?, 'sealed',unixepoch()+80000,0,unixepoch(),unixepoch()+300,unixepoch()+500)`).run(identity,session)
    db.prepare('INSERT INTO activity VALUES (?,?,?,1)').run(session,'local-record',Date.UTC(2020,0,1))
  }
  const env={ARENA_LOCAL_INSPECTION:inspect?'synthetic-only':undefined,ARENA_LOCAL_RETENTION:retain?'1':'0',HEVY_CLIENT_ID:'test',HEVY_CLIENT_SECRET:'fixture',ARENA_TOKEN_KEY:'test',DB:{
    prepare(sql:string){
      const stmt=db.prepare(sql)
      return {bind:(...args:string[])=>({
        run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)})
      })}
    }
  }}
  function post(values:object={},identity=cookie,from=origin,host=origin){
    const body=JSON.stringify({action:'audit',zone:'UTC',...values})
    return app.request(host+'/api/auth/hevy/vault',{method:'POST',headers:{
      'Content-Length':String(body.length),'Content-Type':'application/json',Origin:from,Cookie:'local-session='+identity
    },body},env)
  }
  const session=(zone:string)=>app.request(origin+'/api/auth/hevy/session',{headers:{
    Cookie:'local-session='+cookie,'X-Arena-Portrait':'1','X-Arena-Zone':zone
  }},env)
  const check=(code:string,host=origin,from=origin)=>{
    const body=JSON.stringify({code,lang:'en'})
    return app.request(host+'/api/certificates/check',{method:'POST',headers:{
      'Content-Length':String(body.length),'Content-Type':'application/json',Origin:from
    },body},env)
  }
  return {db,post,session,check,env:env as unknown as Bindings}
}

test('anonymous receipt access requires a local synthetic account and affirmative consent',async()=>{
  expect((await (await setup()).check('a'.repeat(64))).status).toBe(404)
  const {db,post,check}=await setup(false,true)
  const {code}=await (await post({action:'issue',id:'debut',consent:true})).json()
  const consent={action:'publish',code,consent:true}
  expect((await post(consent)).status).toBe(403)
  expect((await check(code,'https://example.org')).status).toBe(404)
  expect((await check(code,origin,'https://example.org')).status).toBe(403)
  db.prepare("UPDATE connections SET account='fixture:synthetic' WHERE account=?").run(cookie)
  expect((await post({...consent,consent:false})).status).toBe(403)
  expect(await (await post(consent,other)).json()).toEqual({status:'unknown'})
  expect(await (await check(code)).json()).toEqual({status:'unknown'})
  const {publication}=await (await post(consent)).json()
  expect(publication.published).toBe(true)
  expect(publication.code===code).toBe(false)
  const lookup=async()=>await (await check(publication.code)).json()
  const visible=await lookup()
  expect(visible).toMatchObject({status:'valid',issuer:'Arena',tier:0,version:1,alias:publication.alias})
  for(const field of ['award','session','account','digest','evidence','historical','days','code','connectedAt','zone','starts']){
    expect(visible).not.toHaveProperty(field)
  }
  const stop={action:'withdraw',code}
  await post(stop,other)
  expect((await lookup()).status).toBe('valid')
  db.exec('UPDATE connections SET events_started=unixepoch()')
  expect(await lookup()).toEqual({status:'pending'})
  await post(stop)
  expect(await lookup()).toEqual({status:'unpublished'})
  db.exec('UPDATE connections SET events_started=0')
  const again=await (await post(consent)).json()
  expect(again.publication.code===publication.code).toBe(false)
  expect(await lookup()).toEqual({status:'unknown'})
  await post({action:'revoke',id:'debut'})
  expect(await (await check(again.publication.code)).json()).toEqual({status:'revoked'})
  db.exec('DELETE FROM connections')
  expect(db.prepare('SELECT * FROM receipt_publications').all()).toHaveLength(0)
})
test('private audit honors the acknowledged account calendar across devices and isolates owners',async()=>{
  const {db,env,post,session}=await setup()
  env.ARENA_WELCOME='1'
  db.prepare(`INSERT INTO account_visits(account,version,acknowledged,welcome,summary,celebrate,zone)
    VALUES(?,1,0,1,1,1,'Europe/Lisbon')`).run(cookie)
  const before=await (await session('Pacific/Auckland')).json()
  expect(before.zone).toBe('Europe/Lisbon')
  expect(await (await post({zone:'Pacific/Auckland'})).json()).toMatchObject({zone:before.zone})
  expect(await (await post({zone:'Pacific/Auckland'},other)).json()).toMatchObject({zone:'Pacific/Auckland'})
  expect((await (await session('America/New_York')).json()).zone).toBe(before.zone)
})


test('a guest lookup fails closed on correction and limits requests without tracking visitors',async()=>{
  const {db,post,check}=await setup(false,true)
  db.prepare("UPDATE connections SET account='fixture:owner' WHERE account=?").run(cookie)
  const {code}=await (await post({action:'issue',id:'debut',consent:true})).json()
  const {publication}=await (await post({action:'publish',code,consent:true})).json()
  db.exec('DELETE FROM activity')
  expect(await (await check(publication.code)).json()).toEqual({status:'revoked'})
  db.exec('UPDATE lookup_quota SET requests=20,minute=unixepoch()/60')
  expect((await check(publication.code)).status).toBe(429)
})
test('remembering a private code needs specific consent and a local gate',async()=>{
  const {post}=await setup()
  expect((await post({action:'retain',consent:true})).status).toBe(403)
  const enabled=await setup(true)
  expect((await enabled.post({action:'retain',consent:false})).status).toBe(403)
  expect((await enabled.post({action:'retain',consent:true,code:'bad'})).status).toBe(400)
})

test('retained stages keep their original import label without changing a later grant',async()=>{
  const {db,post}=await setup(true)
  const time=Date.now()-1800000
  db.exec('UPDATE connections SET expires=unixepoch()+80000')
  db.prepare('UPDATE activity SET started=?').run(time)
  const {code}=await (await post({action:'issue',id:'debut',consent:true})).json()
  const check={action:'verify',code}
  expect(await (await post(check)).json()).toMatchObject({status:'valid',award:{historical:false}})
  await post({action:'retain',code,consent:true})
  const replacement='3'.repeat(64)
  const next=await hash(replacement)
  db.prepare('DELETE FROM connections WHERE session=?').run(await hash(cookie))
  db.prepare(`INSERT INTO connections(account,session,credentials,expires,refresh_at)
    VALUES (?,?, 'sealed',unixepoch()+86400,unixepoch()+500)`).run(cookie,next)
  db.prepare('UPDATE connections SET page=0,events_since=unixepoch(),events_due=unixepoch()+600 WHERE session=?').run(next)
  db.prepare("INSERT INTO activity SELECT session,'correct',?,1 FROM connections WHERE session=?").run(time,next)
  const verify=async()=>await (await post(check,replacement)).json()
  expect(await verify()).toMatchObject({status:'valid',award:{historical:false}})
  const audit=await (await post({action:'audit'},replacement)).json()
  expect(audit.awards.find((award:{id:string})=>award.id==='debut').historical).toBe(false)
  expect(audit.connectedAt*1000).toBeGreaterThan(time)
  await post({action:'forgetCopy',code},replacement)
  expect(await verify()).toMatchObject({status:'valid',award:{historical:false}})
  db.prepare('DELETE FROM activity WHERE session=?').run(next)
  expect((await verify()).status).toBe('corrected')
})

test('only the original account can restore a retained stage after an entirely new sync',async()=>{
  const {db,post}=await setup(true)
  const request={action:'issue',id:'debut',consent:true}
  const {code}=await (await post(request)).json()
  const save={action:'retain',code,consent:true}
  expect(await (await post(save,other)).json()).toEqual({status:'unknown'})
  expect(await (await post(save)).json()).toMatchObject({status:'valid',until:expect.any(Number)})
  expect(JSON.stringify(db.prepare('SELECT * FROM retained_receipts').get())).not.toContain(code)
  const replacement='3'.repeat(64)
  const next=await hash(replacement)
  db.prepare('DELETE FROM connections WHERE session=?').run(await hash(cookie))
  db.prepare(`INSERT INTO connections(account,session,credentials,expires,refresh_at)
    VALUES (?,?, 'sealed',unixepoch()+81000,unixepoch()+500)`).run(cookie,next)
  const verify={action:'verify',code,zone:'America/New_York'}
  expect((await post(verify,replacement)).status).toBe(409)
  db.prepare('UPDATE connections SET page=0,events_since=unixepoch(),events_due=unixepoch()+600 WHERE session=?').run(next)
  db.prepare('INSERT INTO activity VALUES (?,?,?,1)').run(next,'local-record',Date.UTC(2020,0,1))
  expect(await (await post(verify,replacement)).json()).toMatchObject({status:'valid',zone:'UTC'})
  expect((await post(request,replacement)).status).toBe(409)
  expect((await post(verify)).status).toBe(401)
  await post({action:'revoke',id:'debut'},replacement)
  expect(db.prepare('SELECT count(*) AS n FROM retained_receipts').get()?.n).toBe(0)
  expect(await (await post(verify,replacement)).json()).toEqual({status:'revoked'})
})

test('retained codes are withdrawn on correction and removed at expiry before reconnect',async()=>{
  const {db,post,env}=await setup(true)
  const issue={action:'issue',id:'debut',consent:true}
  const {code}=await (await post(issue)).json()
  await post({action:'retain',code,consent:true})
  db.exec('UPDATE connections SET events_started=unixepoch();UPDATE activity SET eligible=0')
  const owner=await hash(cookie)
  await reviewReceipts(env,owner)
  expect(db.prepare('SELECT * FROM retained_receipts').all()).toHaveLength(1)
  db.exec('UPDATE connections SET events_started=0')
  await reviewReceipts(env,owner)
  expect(db.prepare('SELECT * FROM retained_receipts').all()).toHaveLength(0)
  db.exec('UPDATE activity SET eligible=1')
  expect(await (await post({action:'verify',code})).json()).toEqual({status:'corrected'})
  const fresh=await (await post(issue)).json()
  expect(fresh.code===code).toBe(false)
  await post({action:'retain',code:fresh.code,consent:true})
  db.exec('UPDATE retained_receipts SET retain_until=0')
  db.prepare('DELETE FROM connections WHERE account=?').run(cookie)
  db.prepare(`INSERT INTO connections(account,session,credentials,expires,refresh_at)
    VALUES (?,?,'sealed',unixepoch()+81000,unixepoch()+500)`).run(cookie,await hash(cookie))
  expect(db.prepare('SELECT * FROM retained_receipts').all()).toHaveLength(0)
  expect(db.prepare('SELECT * FROM credentials').all()).toHaveLength(0)
})
test('a later device uses the same calendar as the first settled private audit',async()=>{
  const {post,session}=await setup()
  expect((await post({zone:'Europe/Lisbon'})).status).toBe(200)
  const info=await (await session('Pacific/Auckland')).json()
  expect(info).toMatchObject({connected:true,zone:'Europe/Lisbon'})
  expect(await (await post({zone:'Pacific/Auckland'})).json()).toMatchObject({zone:info.zone})
})

test('Monday rollover and daylight saving use local dates and count repeated hours once per day',()=>{
  const now=Date.parse('2026-10-26T00:00:00Z')
  const {starts,data}=localCalendar([
    Date.parse('2026-03-29T00:59:00Z'),Date.parse('2026-03-29T01:00:00Z'),
    Date.parse('2026-10-25T00:30:00Z'),Date.parse('2026-10-25T01:30:00Z'),now,now+1
  ],'Europe/Lisbon',now)
  expect(starts).toEqual([
    {day:'2026-03-29',hour:0},{day:'2026-03-29',hour:2},
    {day:'2026-10-25',hour:1},{day:'2026-10-25',hour:1},{day:'2026-10-26',hour:0}
  ])
  expect(data.days).toBe(3)
  expect(data.missions[0]?.progress).toBe(1)
  expect(localCalendar([now],'America/New_York',now).starts).toEqual([{day:'2026-10-25',hour:20}])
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
test('a later page can supply the earliest eligible date for a private receipt',async()=>{
  const {db,post}=await setup()
  const session=await hash(cookie)
  const first=Date.UTC(2018,0,1)
  db.prepare(`WITH RECURSIVE seq(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM seq WHERE n<4096)
    INSERT INTO activity(session,workout,started,eligible) SELECT ?,printf('a%05d',n),?,1 FROM seq`)
    .run(session,Date.UTC(2021,0,1))
  db.prepare("UPDATE activity SET started=? WHERE session=? AND workout='local-record'").run(first,session)
  const issue=await post({action:'issue',id:'debut',consent:true})
  expect(issue.status).toBe(200)
  const {code}=await issue.json()
  expect(await (await post({action:'verify',code})).json()).toMatchObject({
    status:'valid',award:{date:first/86400000}
  })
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
