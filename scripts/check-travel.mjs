// Build the client and the isolated Worker together. Never inherit remote bindings or issue a live grant.
import {privateBrowser} from '../tests/privateBrowser.ts'
import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {createHash,randomBytes,createHmac} from 'node:crypto'
import {readFileSync,readdirSync,copyFileSync,mkdtempSync,rmSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {unstable_splitSqlQuery} from 'wrangler'

const origin='https://hevy-arena.fromfilipecruz.workers.dev'
const api=origin+'/api/auth/hevy/'
const stage=mkdtempSync('previews/candidate-')
const secret=()=>randomBytes(32).toString('hex')
const digest=value=>createHash('sha256').update(value).digest('hex')
const fixtureUser='travel-owner'
const owner=digest('hevy:'+fixtureUser)
const signing=secret()
const key=randomBytes(32)
const activity={id:'travel-entry',start_time:'2022-01-03T08:30:00Z',exercises:[{sets:[{type:'normal',reps:5}]}]}
const initialAccess=secret()
const refresh=secret()
const earlier={...activity,id:'travel-earlier',start_time:'2021-01-03T08:30:00Z'}
const rotated=secret()
const renewed=secret()
const requests=[]
let signedInBefore=false
async function provider(request){
  const path=new URL(request.url).pathname
  requests.push(path)
  if(path==='/api/token'){
    const form=new URLSearchParams(await request.text())
    if(form.get('grant_type')==='authorization_code')return Response.json({
      access_token:initialAccess,refresh_token:refresh,expires_in:3600,user_id:fixtureUser})
    if(form.get('grant_type')==='refresh_token'&&form.get('refresh_token')===refresh)
      return Response.json({access_token:renewed,refresh_token:rotated,expires_in:3600,user_id:fixtureUser})
    return new Response(null,{status:401})
  }
  if(request.headers.get('Authorization')==='Bearer '+initialAccess){
    if(path==='/v1/workouts')return Response.json({page:1,page_count:1,workouts:signedInBefore?[]:[earlier]})
    if(path==='/v1/workouts/events')return Response.json({page:1,page_count:1,events:[
      ...requests.filter(value=>value===path).length===1?[]:[{type:'deleted',id:earlier.id,deleted_at:'2022-01-04T08:30:00Z'}]
    ]})
  }
  if(request.headers.get('Authorization')!=='Bearer '+renewed)return new Response(null,{status:401})
  if(path==='/v1/workouts/'+activity.id)return Response.json(activity)
  if(path==='/v1/workouts/events')return Response.json({page:1,page_count:1,events:[
    {type:'deleted',id:activity.id,deleted_at:'2022-01-04T08:30:00Z'}
  ]})
  return new Response(null,{status:503})
}
// Phone viewport, built client and the bundled Worker. Everything, including
// the registered hostname, terminates inside this synthetic browser fixture.
async function mobile(worker,sessionCookie,language,returning){
  const chrome=await chromium.launch({channel:'chrome'})
  try{
    const browser=await chrome.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,
      locale:language,timeZone:'UTC',serviceWorkers:'block',reducedMotion:'reduce'})
    const page=await browser.newPage()
    page.setDefaultTimeout(7500)
    const messages=JSON.parse(readFileSync('src/locales/'+language+'.json','utf8'))
    const cookie=sessionCookie.split('=')
    await browser.addCookies([{name:cookie[0],value:cookie[1],url:origin+'/',secure:true,httpOnly:true,sameSite:'Lax'}])
    let writes=0
    await browser.route('**/*',async route=>{
      const req=route.request()
      const url=new URL(req.url())
      if(url.origin!==origin||url.search)return route.abort()
      if(url.pathname.startsWith('/api/')&&!['session','welcome'].some(action=>url.href===api+action))return route.abort()
      const response=await worker.dispatchFetch(req.url(),{
        method:req.method(),headers:{...await req.allHeaders(),'Cf-Access-Jwt-Assertion':permission},
        body:req.postDataBuffer()??undefined})
      if(req.method()==='POST'&&response.status===204)writes++
      return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),
        body:Buffer.from(await response.arrayBuffer())})
    })
    await page.goto(origin+'/#connected')
    await page.locator('header select').selectOption(language)
    const panel=page.locator('section.ceremony')
    const pages=returning?2:5
    for(let n=1;n<=pages;n++){
      await panel.getByText(n+' / '+pages,{exact:false}).first().waitFor()
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
      if(n===pages)break
      await panel.getByRole('button',{name:messages.visitContinue}).click()
    }
    if(returning)await panel.getByText(messages.visitAdjusted).waitFor()
    await panel.getByRole('button',{name:messages.enter}).click()
    await page.locator('.dock').waitFor()
    await page.reload()
    await page.locator('.dock').waitFor()
    assert.equal(writes,1)
  }finally{await chrome.close()}
}
const {config:edge,assertion}=privateBrowser()
const permission=assertion()
let runtime
try{
  const client=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--outDir',resolve(stage,'assets')],
    {stdio:'ignore'})
  assert.equal(client.status,0,'local client bundle failed')
  // Use only the zero-ID dry template. Never pick up the root pilot config,
  // preview URLs, remote DB, or the pilot's public asset-first behavior.
  const template=resolve(stage,'wrangler.json')
  copyFileSync('scripts/travel-dry.json',template)
  const config=JSON.parse(readFileSync(template,'utf8'))
  assert.equal(config.workers_dev,false)
  assert.equal(config.preview_urls,false)
  assert.equal(config.assets.run_worker_first,true)
  assert.equal(config.assets.binding,'TRAVEL_ASSETS')
  assert.deepEqual(config.d1_databases.map(row=>row.binding),['TRAVEL_DB'])
  assert.equal(config.d1_databases[0].database_id,'00000000-0000-0000-0000-000000000000')
  const bundle=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','deploy','--config',template,'--name','isolated-local-check',
    '--dry-run','--outdir',resolve(stage,'bundle')],{env:{...process.env,WRANGLER_SEND_METRICS:'false'},stdio:'ignore'})
  assert.equal(bundle.status,0,'candidate dry build failed')
  runtime=new Miniflare(convertV4MiniflareOptions({
    d1Persist:false,workers:[{name:'restricted',modules:true,scriptPath:resolve(stage,'bundle','travel.js'),compatibilityDate:config.compatibility_date,
    d1Databases:['TRAVEL_DB'],
    bindings:{...edge,ARENA_TRAVEL_OWNER:owner,ARENA_WELCOME:'1',ARENA_PRIVATE_VAULT:'1',HEVY_CLIENT_ID:'fixture',
      HEVY_CLIENT_SECRET:signing,ARENA_TOKEN_KEY:key.toString('base64')},
    serviceBindings:{TRAVEL_ASSETS:request=>{
      const url=new URL(request.url)
      if(request.headers.get('Cookie')||request.headers.get('Cf-Access-Jwt-Assertion'))return new Response(null,{status:403})
      const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
      if(!/^([a-z0-9_-]+\/)*[a-z0-9_-]+\.(html|js|css|svg|woff2|webp|png)$/i.test(file))return new Response(null,{status:404})
      const mime={html:'text/html',css:'text/css',js:'application/javascript',svg:'image/svg+xml',woff2:'font/woff2'}
      try{return new Response(readFileSync(resolve(stage,'assets',file)),{headers:{'Content-Type':mime[file.split('.').pop()]??'application/octet-stream'}})}
      catch{return new Response(null,{status:404})}
    }},
    outboundService:provider}]
  }))
  const authorized=(url,options={})=>runtime.dispatchFetch(url,{...options,
    headers:{...options.headers,'Cf-Access-Jwt-Assertion':permission}})
  const db=await runtime.getD1Database('TRAVEL_DB')
  const probe=async()=> (await authorized(origin+'/api/health')).status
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
  assert.equal((await runtime.dispatchFetch(origin+'/')).status,404)
  assert.equal((await runtime.dispatchFetch(api+'session')).status,404)
  assert.equal((await runtime.dispatchFetch(origin+'/',{headers:{'Cf-Access-Jwt-Assertion':assertion({sub:'other'})}})).status,404)
  async function authorize(){
    const invitation=secret()
    await db.prepare('INSERT INTO oauth_states VALUES (?,unixepoch()+60)').bind('persist:'+digest(invitation)).run()
    const start=await authorized(api+'start',{method:'POST',
      headers:{Origin:origin,'X-Arena-Consent':'welcome','Content-Type':'text/plain'},body:invitation})
    assert.equal(start.status,200)
    const target=new URL((await start.json()).url)
    assert.ok(target.searchParams.get('redirect_uri')===api+'callback')
    const callback=new URL(api+'callback')
    callback.searchParams.set('state',target.searchParams.get('state'))
    callback.searchParams.set('code',secret())
    const finish=()=>authorized(callback.href,{redirect:'manual',headers:{
      Cookie:start.headers.get('set-cookie').split(';')[0]}})
    const connected=await finish()
    assert.equal(connected.status,303)
    assert.ok(connected.headers.get('location')?.endsWith('#connected'))
    const session=connected.headers.getSetCookie().find(value=>value.startsWith('__Host-session=')).split(';')[0].split('=')[1]
    assert.ok(session)
    assert.ok((await finish()).headers.get('location')?.endsWith('#failed'))
    return session
  }
  const session=await authorize()
  const headers={Origin:origin,Cookie:'__Host-session='+session,
    'X-Arena-Portrait':'1','X-Arena-Zone':'UTC','Content-Type':'application/json'}
  const read=async()=> (await authorized(api+'session',{headers})).json()
  const before=await read()
  headers['X-Arena-Continuity']=before.continuity
  const sync=async()=>{
    await db.prepare('UPDATE connections SET checked_at=0').run()
    const result=await authorized(api+'sync',{method:'POST',headers})
    assert.equal((await result.json()).status,'complete')
  }
  assert.equal(before.page,1)
  await sync()
  assert.equal((await read()).portrait,null)
  await sync()
  const initial=await read()
  assert.deepEqual(initial.portrait,[Date.parse(earlier.start_time)])
  const disconnect=()=>authorized(api+'disconnect',{method:'POST',headers})
  delete headers['X-Arena-Continuity']
  assert.equal((await disconnect()).status,409)
  headers['X-Arena-Continuity']=secret()
  assert.equal((await disconnect()).status,409)
  headers['X-Arena-Continuity']=initial.continuity
  for(const action of ['profile','sync','vault','welcome','logout','disconnect']){
    const stale=await authorized(api+action,{method:'POST',
      headers:{...headers,'X-Arena-Continuity':secret()}})
    assert.equal(stale.status,409)
  }
  assert.equal(initial.connected,true)
  assert.equal(initial.welcome?.mode,'first')
  const {guard,day,revision,version}=initial.welcome
  const ack=()=>authorized(api+'welcome',{headers,method:'POST',
    body:JSON.stringify({action:'ack',guard,day,revision,version})})
  await mobile(runtime,headers.Cookie,'en',false)
  assert.equal((await ack()).status,409)
  assert.equal((await read()).welcome.mode,'home')
  const receipt=async(fields,cookie=headers.Cookie)=>{
    const body=JSON.stringify({zone:'UTC',...fields})
    return authorized(api+'vault',{method:'POST',headers:{...headers,Cookie:cookie},body})
  }
  const issued=await receipt({action:'issue',id:'debut',consent:true})
  assert.equal(issued.status,200)
  const {code}=await issued.json()
  const verify=async()=> (await (await receipt({action:'verify',code})).json()).status
  assert.equal(await verify(),'valid')
  assert.equal((await receipt({action:'publish',code,consent:true})).status,404)
  assert.equal((await receipt({action:'verify',code},headers.Cookie.split('=')[0]+'='+secret())).status,409)
  const other=await authorized(api+'session',{headers:{...headers,Cookie:'__Host-session='+secret()}})
  assert.equal((await other.json()).connected,false)
  await db.prepare('UPDATE travel_owner SET enabled=0').run()
  assert.equal((await authorized(api+'session',{headers})).status,404)
  await db.prepare('UPDATE travel_owner SET enabled=1').run()
  assert.equal((await read()).welcome.mode,'home')
  await db.prepare('UPDATE connections SET events_due=0').run()
  await sync()
  assert.equal(await verify(),'corrected')
  const updated=await read()
  assert.equal(updated.welcome.changes.adjusted,true)
  await mobile(runtime,headers.Cookie,'pt-PT',true)
  const history=await read()
  const preferences={welcome:true,summary:true,celebrate:false}
  const choice=history.welcome
  const change=async()=>authorized(api+'welcome',{headers,method:'POST',
    body:JSON.stringify({action:'settings',guard:choice.guard,day:choice.day,revision:choice.revision,
      version:choice.version,...preferences})})
  assert.equal((await change()).status,204)
  assert.equal((await authorized(api+'logout',{headers,method:'POST'})).status,204)
  assert.equal((await read()).connected,false)
  signedInBefore=true
  const newSession=await authorize()
  assert.ok(newSession!==session)
  headers.Cookie='__Host-session='+newSession
  assert.equal((await disconnect()).status,409)
  const returning=await read()
  assert.ok(returning.continuity!==initial.continuity)
  headers['X-Arena-Continuity']=returning.continuity
  await sync()
  await sync()
  const restored=await read()
  assert.equal(restored.welcome.mode,'home')
  assert.deepEqual(restored.welcome.settings,preferences)
  assert.equal(await verify(),'unknown')
  assert.equal((await change()).status,409)
  await db.prepare('UPDATE connections SET refresh_at=0,checked_at=unixepoch()+120').run()
  const send=async(userId,valid=true)=>{
    const body=JSON.stringify({type:'workout.created',userId,workoutId:activity.id})
    const mac=createHmac('sha256',signing).update(body).digest('hex')
    return runtime.dispatchFetch(origin+'/api/webhooks/hevy',{method:'POST',
      headers:{'Hevy-Signature':'sha256='+mac},body:valid?body:body+' '})
  }
  assert.equal((await send(fixtureUser,false)).status,401)
  assert.equal((await send('another-user')).status,200)
  const queued=async()=> (await db.prepare('SELECT count(*) AS n FROM workout_events').first()).n
  assert.equal(await queued(),0)
  assert.equal((await send(fixtureUser)).status,200)
  assert.equal((await send(fixtureUser)).status,200)
  assert.equal(await queued(),1)
  assert.equal((await read()).portrait,null)
  const tick=async()=>{
    await db.prepare('UPDATE connections SET checked_at=0').run()
    const result=await (await runtime.getWorker()).scheduled({cron:config.triggers.crons[0]})
    assert.equal(result.outcome,'ok')
  }
  await tick()
  assert.equal(await queued(),1)
  await tick()
  assert.equal(await queued(),0)
  assert.equal((await read()).portrait?.length,1)
  await db.prepare('UPDATE connections SET events_due=0').run()
  await tick()
  assert.equal((await read()).portrait?.length,0)
  assert.deepEqual(requests,['/api/token','/v1/workouts','/v1/workouts/events','/v1/workouts/events','/api/token','/v1/workouts','/v1/workouts/events','/api/token','/v1/workouts/'+activity.id,'/v1/workouts/events'])
  const end=await authorized(api+'disconnect',{method:'POST',headers})
  assert.equal(end.status,204)
  assert.equal((await db.prepare('SELECT count(*) AS n FROM account_visits').first()).n,0)
  assert.equal((await db.prepare('SELECT count(*) AS n FROM credentials').first()).n,0)
  console.log('Private local candidate passed with '+files.length+' migrations, isolated owner, pause, recovery and erasure.')
}finally{
  await runtime?.dispose()
  rmSync(stage,{recursive:true,force:true})
}
