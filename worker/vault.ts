import {visitZone} from './welcome'
import {Hono} from 'hono'
import {getCookie} from 'hono/cookie'
import type { Bindings } from './connection'
import {hash,lifetime,random} from './identity'
import {localCalendar} from '../src/trainingCalendar'
import {journal,type Award} from '../src/journal'
import {discoveries} from './discoveries'
import {evidenceGuard as guard,settled,startsFor} from './evidence'
import {hasReceipts} from './profile'
import {inspectionEnabled,publicationFor} from './publication'

type Stage=Award&{version?:number,family?:string,atUnlock?:number}
type RecordRow={connected:number|null,digest:string,award:string,tier:number,version:number,earned:number,issued:number,evidence:string,status:string}
const zonePattern=/^[A-Za-z0-9_+./-]{1,64}$/

export function evaluatePrivate(times:number[],zone:string,now:number,pt:boolean|string,connectedAt=now){
  return assess(times,zone,now,pt,connectedAt).evaluated
}

function assess(times:number[],zone:string,now:number,pt:boolean|string,connectedAt:number){
  const {data,eligible,starts}=localCalendar(times,zone,now)
  const earliest=new Map<number,number>()
  starts.forEach((start,i)=>{
    const date=Date.parse(start.day+'T00:00:00Z')/86400000
    earliest.set(date,Math.min(earliest.get(date)??Infinity,eligible[i]!))
  })
  const regular=journal(data).awards.flatMap((a:Stage)=>a.date===undefined?[]:[{
    id:a.id,motif:a.motif,family:a.family,tier:a.tier,version:a.version??1,date:a.date,value:a.atUnlock??a.goal,goal:a.goal
  }])
  const counts=new Map(data.calendar.map(({day},i)=>[day,i+1]))
  const evaluated=[...regular,...discoveries(data,pt)].map(a=>({
    ...a,days:counts.get(a.date)??0,historical:(earliest.get(a.date)??Infinity)<connectedAt
  }))
  return {evaluated,earliest}
}

async function evaluateOwner(env:Bindings,session:string,zone:string,pt:boolean|string){
  const {DB}=env
  const row=await DB.prepare(`SELECT expires,evidence_revision AS revision FROM connections c
    WHERE session=? AND ${settled}`).bind(session).first<{expires:number,revision:number}>()
  if(!row)return
  const starts=await startsFor(DB,session,row.revision)
  if(!starts)return
  const connectedAt=row.expires-lifetime
  const {evaluated,earliest}=assess(starts,zone,Date.now(),pt,connectedAt*1000)
  const evidence=(a:typeof evaluated[number])=>JSON.stringify([a.days,a.goal,a.value,a.historical])
  const stages=new Map(evaluated.map(a=>[String(a.id),a]))
  function match(cert:RecordRow){
    const a=stages.get(cert.award)
    if(!a||a.tier!==cert.tier||a.version!==cert.version||a.date!==cert.earned)return
    const original={...a,historical:(earliest.get(a.date)??Infinity)<(cert.connected??connectedAt)*1000}
    if(evidence(original)===cert.evidence)return original
  }
  return {row,connectedAt,evaluated,evidence,match}
}

async function correct(env:Bindings,session:string,review:NonNullable<Awaited<ReturnType<typeof evaluateOwner>>>){
  const {DB}=env
  const list=await DB.prepare(`SELECT digest,award,tier,version,earned,evidence,issued,status,connected FROM credentials
    WHERE session=? AND status='valid'`).bind(session).all<RecordRow>()
  const affected=list.results.filter(cert=>!review.match(cert)).map(cert=>cert.digest)
  if(affected.length){
    await DB.prepare(`UPDATE credentials SET status='corrected' WHERE session=? AND status='valid'
      AND digest IN (SELECT value FROM json_each(?)) AND EXISTS (${guard})`)
      .bind(session,JSON.stringify(affected),session,review.row.revision).run()
  }
  if(!await DB.prepare(guard).bind(session,review.row.revision).first())return
  return list.results.filter(cert=>!affected.includes(cert.digest))
}

// Keep scheduled evaluation confined to the local, explicitly enabled candidate.
// The interactive paths also check live evidence if the scheduled review was interrupted.
export async function reviewReceipts(env:Bindings,session:string){
  if(env.ARENA_LOCAL_RETENTION!=='1')return
  const limit=await env.DB.prepare(`SELECT zone FROM vault_limits v WHERE session=?
    AND EXISTS (SELECT 1 FROM credentials WHERE session=v.session AND status='valid')`)
    .bind(session).first<{zone:string}>()
  if(!limit)return
  const review=await evaluateOwner(env,session,limit.zone,false)
  if(review)await correct(env,session,review)
}

export const vault=new Hono<{Bindings:Bindings&{ARENA_PRIVATE_VAULT?:string}}>()
// Mounted inside the OAuth router, inheriting its origin, CSRF and configuration checks.
vault.post('/',async c=>{
  const local=new URL(c.req.url).origin==='http://localhost:3000'
  if(!local&&c.env.ARENA_PRIVATE_VAULT!=='1')return c.body(null,404)
  const cookie=getCookie(c,local?'local-session':'__Host-session')??''
  if(!/^[a-f0-9]{64}$/.test(cookie))return c.body(null,401)
  const length=Number(c.req.header('Content-Length'))
  if(c.req.header('Content-Type')!=='application/json'||!Number.isInteger(length)||length<2||length>512)return c.body(null,400)
  const body=await c.req.json<Record<string,unknown>>().catch(()=>null)
  if(typeof body?.zone!=='string'||!zonePattern.test(body.zone)||typeof body.action!=='string'||!['audit','issue','verify','revoke','retain','publish','withdraw','forgetCopy'].includes(body.action))return c.body(null,400)
  const origin=new URL(c.req.url).origin
  if((body.action==='publish'||body.action==='withdraw')&&!inspectionEnabled(origin,c.env))return c.body(null,404)
  if(body.action==='publish'&&body.consent!==true)return c.body(null,403)
  const consentAvailable=local&&c.env.ARENA_LOCAL_RETENTION==='1'
  if(body.action==='retain'&&(!consentAvailable||body.consent!==true))return c.body(null,403)
  let zone:string
  try{zone=new Intl.DateTimeFormat('en',{timeZone:body.zone}).resolvedOptions().timeZone}catch{return c.body(null,400)}
  const session=await hash(cookie)
  const {DB}=c.env
  const accountZone=await visitZone(c.env,session)
  const limit=await DB.prepare(`INSERT INTO vault_limits(session,zone,minute,requests)
    SELECT session,?,unixepoch()/60,1 FROM connections WHERE session=? AND expires>unixepoch()
    ON CONFLICT(session) DO UPDATE SET minute=excluded.minute,
      requests=CASE WHEN minute=excluded.minute THEN requests+1 ELSE 1 END
    RETURNING zone,requests`).bind(accountZone??zone,session).first<{zone:string,requests:number}>()
  if(!limit)return c.body(null,401)
  if(limit.requests>20)return c.body(null,429)
  // Withdrawal is owner-scoped even while the history is unsettled or new
  // consents are disabled. The session credential and publication are separate.
  if(body.action==='forgetCopy'){
    if(!local||!await hasReceipts(c.env))return c.body(null,404)
    if(typeof body.code!=='string'||!/^[a-f0-9]{64}$/.test(body.code))return c.body(null,400)
    await DB.prepare(`DELETE FROM retained_receipts WHERE digest=? AND account IN
      (SELECT account FROM connections WHERE session=? AND expires>unixepoch() AND credentials<>'')`)
      .bind(await hash('vault:'+body.code),session).run()
    return c.json({status:'copyRemoved'})
  }
  if(body.action==='withdraw'){
    if(typeof body.code!=='string'||!/^[a-f0-9]{64}$/.test(body.code))return c.body(null,400)
    await DB.prepare(`UPDATE receipt_publications SET withdrawn=unixepoch(),alias=''
      WHERE digest=? AND withdrawn IS NULL AND digest IN (SELECT digest FROM credentials WHERE session=?)`)
      .bind(await hash('vault:'+body.code),session).run()
    return c.json({status:'unpublished'})
  }
  // Revocation remains possible during a pending sync.
  if(body.action==='revoke'){
    if(typeof body.id!=='string')return c.body(null,400)
    await DB.prepare("UPDATE credentials SET status='revoked' WHERE session=? AND award=? AND status='valid'")
      .bind(session,body.id).run()
    return c.json({revoked:true})
  }
  zone=limit.zone
  const durable=local&&await hasReceipts(c.env)
  if(body.action==='retain'&&!durable)return c.body(null,409)
  const review=await evaluateOwner(c.env,session,zone,typeof body.lang==='string'?body.lang:false)
  if(!review)return c.body(null,409)
  const {row,connectedAt,evaluated,evidence,match}=review
  // Owner lookup never accepts a recipient from the client. Never disclose a foreign receipt.
  if(body.action==='verify'||body.action==='retain'||body.action==='publish'){
    if(typeof body.code!=='string'||!/^[a-f0-9]{64}$/.test(body.code))return c.body(null,400)
    const digest=await hash('vault:'+body.code)
    const cert=await DB.prepare(`SELECT * FROM credentials WHERE session=? AND digest=? AND EXISTS (${guard})`)
      .bind(session,digest,session,row.revision).first<RecordRow>()
    if(!cert)return c.json({status:'unknown'})
    if(cert.status!=='valid')return c.json({status:cert.status})
    const award=match(cert)
    if(!award){
      await DB.prepare(`UPDATE credentials SET status='corrected' WHERE session=? AND digest=? AND status='valid' AND EXISTS (${guard})`)
        .bind(session,digest,session,row.revision).run()
      return c.json({status:'corrected'})
    }
    if(body.action==='retain'){
      const saved=await DB.prepare(`INSERT INTO retained_receipts(account,digest,award,tier,version,earned,issued,evidence,zone,connected)
        SELECT c.account,r.digest,r.award,r.tier,r.version,r.earned,r.issued,r.evidence,?,COALESCE(r.connected,?)
        FROM credentials r JOIN connections c ON c.session=r.session
        WHERE r.session=? AND r.digest=? AND r.status='valid' AND EXISTS (${guard})
        ON CONFLICT(digest) DO UPDATE SET consented=unixepoch(),retain_until=unixepoch()+2592000
        WHERE retained_receipts.account=excluded.account RETURNING retain_until`)
        .bind(zone,connectedAt,session,digest,session,row.revision).first<{retain_until:number}>()
      if(!saved)return c.body(null,409)
      return c.json({status:'valid',award,issued:cert.issued,zone,expires:row.expires,until:saved.retain_until,consentAvailable})
    }
    const saved=durable?await DB.prepare(`SELECT retain_until FROM retained_receipts WHERE digest=?
      AND account IN (SELECT account FROM connections WHERE session=?) AND retain_until>unixepoch()`)
      .bind(digest,session).first<{retain_until:number}>():null
    const publication=await publicationFor(c.env,origin,session,digest,row.revision,body.action==='publish')
    if(body.action==='publish'&&!publication?.published)return c.body(null,403)
    return c.json({status:'valid',award,issued:cert.issued,zone,expires:row.expires,until:saved?.retain_until,consentAvailable,publication})
  }
  if(body.action==='issue'){
    const a=evaluated.find(a=>a.id===body.id)
    if(!a||body.consent!==true)return c.body(null,403)
    const code=random()
    const result=await DB.prepare(`INSERT OR IGNORE INTO credentials(session,digest,award,tier,version,earned,evidence,connected)
      SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (${guard})`)
      .bind(session,await hash('vault:'+code),a.id,a.tier,a.version,a.date,evidence(a),connectedAt,session,row.revision).run()
    if(result.meta.changes!==1)return c.body(null,409)
    return c.json({code})
  }
  const list=await correct(c.env,session,review)
  if(!list)return c.body(null,409)
  const awards=evaluated.map(a=>{
    const cert=list.find(r=>r.award===a.id&&r.tier===a.tier)
    return cert?{...match(cert),issued:cert.issued}:a
  })
  return c.json({awards,zone,expires:row.expires,connectedAt})
})
