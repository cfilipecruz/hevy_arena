// Run after the client build. Never inherit remote bindings or issue a live grant.
import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {unstable_splitSqlQuery} from 'wrangler'

const origin='https://hevy-arena.fromfilipecruz.workers.dev'
const api=origin+'/api/auth/hevy/'
const stage=mkdtempSync('previews/candidate-')
const secret=()=>randomBytes(32).toString('hex')
const digest=value=>createHash('sha256').update(value).digest('hex')
const owner=secret()
const session=secret()
let runtime
try{
  const bundle=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','deploy','worker/travel.ts',
    '--dry-run','--outdir',stage],{env:{...process.env,WRANGLER_SEND_METRICS:'false'},stdio:'ignore'})
  assert.equal(bundle.status,0,'candidate dry build failed')
  runtime=new Miniflare(convertV4MiniflareOptions({
    d1Persist:false,workers:[{name:'restricted',modules:true,scriptPath:resolve(stage,'travel.js'),compatibilityDate:'2026-10-01',
    d1Databases:['TRAVEL_DB'],
    bindings:{ARENA_TRAVEL_OWNER:owner,ARENA_WELCOME:'1',ARENA_PRIVATE_VAULT:'1',HEVY_CLIENT_ID:'fixture',
      HEVY_CLIENT_SECRET:secret(),ARENA_TOKEN_KEY:randomBytes(32).toString('base64')},
    outboundService:()=>new Response(null,{status:503})}]
  }))
  const db=await runtime.getD1Database('TRAVEL_DB')
  const probe=async()=> (await runtime.dispatchFetch(origin+'/api/health')).status
  assert.equal(await probe(),404)
  const files=readdirSync('migrations').filter(name=>name.endsWith('.sql')).sort()
  for(const path of [...files.map(file=>'migrations/'+file),'scripts/travel-owner.sql']){
    const sql=unstable_splitSqlQuery(readFileSync(path,'utf8'))
    await db.batch(sql.map(query=>db.prepare(query)))
  }
  await db.prepare('INSERT INTO travel_owner(singleton,account) VALUES(1,?)').bind(owner).run()
  assert.equal(await probe(),404)
  await db.prepare('UPDATE travel_owner SET enabled=1').run()
  assert.equal(await probe(),200)
  await db.prepare(`INSERT INTO connections(account,session,credentials,refresh_at,expires,page,events_since,events_due)
    VALUES(?,?,'synthetic',unixepoch()+600,unixepoch()+3600,0,unixepoch(),unixepoch()+300)`).bind(owner,digest(session)).run()
  const headers={Origin:origin,Cookie:'__Host-session='+session,
    'X-Arena-Portrait':'1','X-Arena-Zone':'UTC','Content-Type':'application/json'}
  const read=async()=> (await runtime.dispatchFetch(api+'session',{headers})).json()
  await db.prepare("INSERT INTO activity SELECT session,'old',1600000000000,1 FROM connections").run()
  const initial=await read()
  const disconnect=()=>runtime.dispatchFetch(api+'disconnect',{method:'POST',headers})
  assert.equal((await disconnect()).status,409)
  headers['X-Arena-Continuity']=secret()
  assert.equal((await disconnect()).status,409)
  headers['X-Arena-Continuity']=initial.continuity
  for(const action of ['profile','sync','vault','welcome','logout','disconnect']){
    const stale=await runtime.dispatchFetch(api+action,{method:'POST',
      headers:{...headers,'X-Arena-Continuity':secret()}})
    assert.equal(stale.status,409)
  }
  assert.equal(initial.connected,true)
  assert.equal(initial.welcome?.mode,'first')
  const {guard,day,revision,version}=initial.welcome
  const ack=()=>runtime.dispatchFetch(api+'welcome',{headers,method:'POST',
    body:JSON.stringify({action:'ack',guard,day,revision,version})})
  assert.equal((await ack()).status,204)
  assert.equal((await ack()).status,409)
  assert.equal((await read()).welcome.mode,'home')
  const receipt=async(fields,cookie=headers.Cookie)=>{
    const body=JSON.stringify({zone:'UTC',...fields})
    return runtime.dispatchFetch(api+'vault',{method:'POST',headers:{...headers,Cookie:cookie},body})
  }
  const issued=await receipt({action:'issue',id:'debut',consent:true})
  assert.equal(issued.status,200)
  const {code}=await issued.json()
  const verify=async()=> (await (await receipt({action:'verify',code})).json()).status
  assert.equal(await verify(),'valid')
  assert.equal((await receipt({action:'publish',code,consent:true})).status,404)
  assert.equal((await receipt({action:'verify',code},headers.Cookie.split('=')[0]+'='+secret())).status,409)
  const other=await runtime.dispatchFetch(api+'session',{headers:{...headers,Cookie:'__Host-session='+secret()}})
  assert.equal((await other.json()).connected,false)
  await db.prepare('UPDATE travel_owner SET enabled=0').run()
  assert.equal((await runtime.dispatchFetch(api+'session',{headers})).status,404)
  await db.prepare('UPDATE travel_owner SET enabled=1').run()
  assert.equal((await read()).welcome.mode,'home')
  await db.prepare('DELETE FROM activity').run()
  assert.equal(await verify(),'corrected')
  const updated=await read()
  assert.equal(updated.welcome.changes.adjusted,true)
  const end=await runtime.dispatchFetch(api+'disconnect',{method:'POST',headers})
  assert.equal(end.status,204)
  assert.equal((await db.prepare('SELECT count(*) AS n FROM account_visits').first()).n,0)
  assert.equal((await db.prepare('SELECT count(*) AS n FROM credentials').first()).n,0)
  console.log('Private local candidate passed with '+files.length+' migrations, isolated owner, pause, recovery and erasure.')
}finally{
  await runtime?.dispose()
  rmSync(stage,{recursive:true,force:true})
}
