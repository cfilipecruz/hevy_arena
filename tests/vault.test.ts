import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {test,expect} from 'vitest'
import app from '../worker'
import {hash} from '../worker/identity'
import {evaluatePrivate} from '../worker/vault'
import {localCalendar} from '../src/trainingCalendar'

const origin='http://localhost:3000'
const cookie='1'.repeat(64),other='2'.repeat(64)
async function setup(){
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
  const env={HEVY_CLIENT_ID:'test',HEVY_CLIENT_SECRET:'fixture',ARENA_TOKEN_KEY:'test',DB:{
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
  return {db,post,session}
}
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
