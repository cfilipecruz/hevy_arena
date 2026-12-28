import {test,expect} from 'vitest'
import {setup,cookie,other,origin} from './privateFixture'
import app from '../worker'
import {hash} from '../worker/identity'

test('server issues goals and dated season passes, restores preferences and rejects stale activity',async()=>{
  const {db,profile,env}=await setup()
  const session=await hash(cookie)
  const insert=db.prepare('INSERT INTO activity VALUES (?,?,?,1)')
  for(let week=0;week<9;week++){
    insert.run(session,'week-'+week,Date.UTC(2025,0,6+week*7,12))
  }
  for(let week=0;week<4;week++){
    insert.run(session,'later-'+week,Date.UTC(2025,3,7+week*7,12))
  }
  const enabled=await profile({action:'enable',version:0})
  const first=await enabled.json()
  expect(first.evidence.archive.some((q:{division:number})=>q.division===1)).toBe(true)
  expect(first.evidence.passes.length).toBe(2)
  const period=first.evidence.passes[1]
  let version=first.version
  const assign=async(field:string,value:unknown)=>{
    const response=await profile({action:'set',field,value,version})
    expect(response.status).toBe(200)
    version=(await response.json()).version
  }
  await assign('period',period)
  await assign('pin','ticket')
  await assign('theme',first.evidence.colours.at(-1))
  await assign('slot',{index:0,id:'rookie'})
  await assign('slot',{index:2,id:first.evidence.medals[0]})
  await assign('slot',{index:1,id:first.evidence.medals[0]})
  expect((await profile({action:'set',field:'slot',value:{index:2,id:'unknown'},version})).status).toBe(403)
  await assign('title','regular')
  await assign('guided',false)
  const start=Date.UTC(2025,0,6)/86400000
  await assign('reaction',{start,id:'grit'})
  const previousWeek=await profile({action:'set',field:'challenge',start:start+7,objective:'attendance',goal:1,version})
  expect(previousWeek.status).toBe(200)
  version=(await previousWeek.json()).version
  const won=await profile({action:'set',field:'challenge',start,objective:'attendance',goal:1,version})
  expect(won.status).toBe(200)
  version=(await won.json()).version
  await assign('title','coach')
  const earned=await (await profile()).json()
  const logout=await app.request(origin+'/api/auth/hevy/logout',{method:'POST',headers:{Origin:origin,Cookie:'local-session='+cookie}},env)
  expect(logout.status).toBe(204)
  const device='4'.repeat(64)
  const replacement=await hash(device)
  db.prepare(`INSERT INTO connections(account,session,credentials,expires,page,events_since,events_due,refresh_at)
    VALUES (?,?, 'sealed',unixepoch()+80000,0,unixepoch(),unixepoch()+300,unixepoch()+500)`).run(cookie,replacement)
  db.prepare('UPDATE connections SET page=1 WHERE session=?').run(replacement)
  expect((await profile({},device)).status).toBe(409)
  db.prepare('UPDATE connections SET page=0 WHERE session=?').run(replacement)
  insert.run(replacement,'replacement-initial',Date.UTC(2020,0,1))
  for(let week=0;week<9;week++)insert.run(replacement,'replacement-'+week,Date.UTC(2025,0,6+week*7,12))
  for(let week=0;week<4;week++){
    insert.run(replacement,'later-replacement-'+week,Date.UTC(2025,3,7+week*7,12))
  }
  const saved=await (await profile({zone:'Asia/Tokyo'},device)).json()
  expect(saved.zone).toBe('UTC')
  expect(saved.state).toEqual(earned.state)
  expect(saved.evidence).toEqual(earned.evidence)
  expect(saved.state.showcase).toEqual(['rookie',first.evidence.medals[0],'',''])
  expect(saved.evidence.pins).toEqual(expect.arrayContaining(['stamp','ticket']))
  expect((await profile({},other)).status).toBe(204)
  version=saved.version
  expect(saved.state).toMatchObject({title:'coach',pin:'ticket',period,guided:false,reactions:{[start]:'grit'}})
  expect((await profile({action:'set',field:'period',value:period+7,version},device)).status).toBe(403)
  const previous=db.prepare('SELECT history_revision AS revision FROM connections WHERE session=?').get(replacement)
  db.prepare('DELETE FROM activity WHERE session=?').run(replacement)
  expect((await profile({...previous,action:'set',field:'guided',value:true,version},device)).status).toBe(409)
  const updated=await (await profile({},device)).json()
  expect(updated.state).toMatchObject({title:'rookie',pin:'none',period:null,reactions:{},showcase:['rookie','','','']})
  expect(updated.evidence.passes).toEqual([])
  expect(updated.evidence.pins).not.toContain('stamp')
  expect(updated.evidence.completed[0].completed).toBeNull()
  expect(updated.evidence.archive).toHaveLength(1)
  db.close()
})

test('forget removes one profile only, stale writes and unsupported origins cannot resurrect it',async()=>{
  const {profile,db}=await setup()
  for(const identity of [cookie,other])expect((await profile({action:'enable',version:0},identity)).status).toBe(200)
  const {version}=await (await profile()).json()
  expect((await profile({action:'forget',version:version+1})).status).toBe(409)
  expect((await profile({action:'forget',version})).status).toBe(204)
  expect((await profile()).status).toBe(204)
  expect((await profile({action:'set',version,field:'guided',value:false})).status).toBe(409)
  expect((await profile({},other)).status).toBe(200)
  expect((await profile({},other,'https://unrelated.example','https://unrelated.example')).status).toBe(404)
  expect((await profile({action:'enable',zone:'not/a/zone',version:0})).status).toBe(400)
  expect((await profile({action:'enable',zone:'UTC',version:0})).status).toBe(200)
  expect((await profile({action:'forget',version})).status).toBe(409)
  expect((await profile({action:'set',version,field:'guided',value:false})).status).toBe(409)
  db.prepare('UPDATE connections SET expires=0 WHERE session=?').run(await hash(cookie))
  db.prepare('DELETE FROM connections WHERE expires=0').run()
  expect(db.prepare('SELECT count(*) AS total FROM private_progress').get()?.total).toBe(2)
  db.close()
})

test('an activity revision invalidates a cached view, races during a read cannot mint a reward',async()=>{
  let pages=0
  let edit=false
  const {db,profile}=await setup(database=>{
    pages++
    if(edit)database.exec('UPDATE activity SET started=started+1000')
  })
  const enabled=await profile({action:'enable',version:0})
  expect(enabled.status).toBe(200)
  const {version}=await enabled.json()
  const ready=pages
  expect(ready).toBeGreaterThan(0)
  expect((await profile()).status).toBe(200)
  expect((await profile({action:'set',field:'seen',value:'weeklyCard',version})).status).toBe(200)
  expect(pages).toBe(ready)
  edit=true
  expect((await profile({action:'set',field:'challenge',objective:'attendance',goal:1,
    start:Date.UTC(2019,11,30)/86400000,version:version+1})).status).toBe(409)
  edit=false
  expect((await (await profile()).json()).state.attempts).toEqual([])
  expect(pages).toBeGreaterThan(ready)
  db.close()
})

test('pending history cannot leak progress or commit changes',async()=>{
  const {profile,db}=await setup()
  const {version}=await (await profile({action:'enable',version:0})).json()
  for(const sql of ['UPDATE connections SET events_page=2','UPDATE connections SET events_page=1,page=1',
    'UPDATE connections SET page=0,expires=0']){
    db.exec(sql)
    expect((await profile()).status).toBe(409)
    expect((await profile({action:'set',field:'guided',value:true,version})).status).toBe(409)
  }
  expect(db.prepare('SELECT version FROM private_progress').get()?.version).toBe(version)
  db.close()
})
