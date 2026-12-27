import {Hono} from 'hono'
import {getCookie} from 'hono/cookie'
import {hash,lifetime,random,type Bindings} from './connection'
import {score} from '../src/lab/progression'
import {journal,type Award} from '../src/journal'
import {discoveries} from './discoveries'

type Stage=Award&{version?:number,family?:string,atUnlock?:number}
type RecordRow={nonce:string|null,digest:string,award:string,tier:number,version:number,earned:number,issued:number,evidence:string,status:string}
const zonePattern=/^[A-Za-z0-9_+./-]{1,64}$/
const ready=`expires>unixepoch() AND page=0 AND credentials<>'' AND busy_until<=unixepoch()
  AND events_due>unixepoch() AND events_started=0 AND events_since>0
  AND NOT EXISTS (SELECT 1 FROM workout_events WHERE session=c.session)
  AND NOT EXISTS (SELECT 1 FROM activity_changes WHERE session=c.session)
  AND NOT EXISTS (SELECT 1 FROM activity WHERE session=c.session AND eligible IS NULL)
  AND (SELECT count(*) FROM activity WHERE session=c.session AND eligible=1)<=4096`
const facts=`(SELECT json_group_array(started) FROM
  (SELECT started FROM activity WHERE session=c.session AND eligible=1 ORDER BY started))`

export function evaluatePrivate(times:number[],zone:string,now:number,pt:boolean,connectedAt=now){
  const calendar=new Intl.DateTimeFormat('sv-SE',{
    timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'
  })
  const local=(time:number)=>{
    const value=calendar.format(time)
    return {day:value.slice(0,10),hour:Number(value.slice(-2))}
  }
  const eligible=times.filter(ms=>Number.isSafeInteger(ms)&&ms>0&&ms<=now)
  const starts=eligible.map(local)
  const imported=new Set(starts.filter((_,i)=>eligible[i]!<connectedAt).map(({day})=>Date.parse(day+'T00:00:00Z')/86400000))
  const data=score(starts,local(now).day)
  const regular=journal(data).awards.flatMap((a:Stage)=>a.date===undefined?[]:[{
    id:a.id,motif:a.motif,family:a.family,tier:a.tier,version:a.version??1,date:a.date,value:a.atUnlock??a.goal,goal:a.goal
  }])
  const counts=new Map(data.calendar.map(({day},i)=>[day,i+1]))
  return [...regular,...discoveries(data,pt)].map(a=>({
    ...a,days:counts.get(a.date)??0,historical:imported.has(a.date)
  }))
}

// The per-issuance nonce is public to the database. Only the authenticated
// browser cookie can reproduce the corresponding code, never its D1 digest.
async function receiptCode(cookie:string,nonce:string,award:string){
  const bytes=new TextEncoder()
  const key=await crypto.subtle.importKey('raw',bytes.encode(cookie),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  const signature=await crypto.subtle.sign('HMAC',key,bytes.encode('arena:receipt:v1:'+nonce+':'+award))
  return Array.from(new Uint8Array(signature),v=>v.toString(16).padStart(2,'0')).join('')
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
  if(typeof body?.zone!=='string'||!zonePattern.test(body.zone)||typeof body.action!=='string'||!['audit','open','issue','verify','revoke'].includes(body.action))return c.body(null,400)
  let zone:string
  try{zone=new Intl.DateTimeFormat('en',{timeZone:body.zone}).resolvedOptions().timeZone}catch{return c.body(null,400)}
  const session=await hash(cookie)
  const {DB}=c.env
  const limit=await DB.prepare(`INSERT INTO vault_limits(session,zone,minute,requests)
    SELECT session,?,unixepoch()/60,1 FROM connections WHERE session=? AND expires>unixepoch()
    ON CONFLICT(session) DO UPDATE SET minute=excluded.minute,
      requests=CASE WHEN minute=excluded.minute THEN requests+1 ELSE 1 END
    RETURNING zone,requests`).bind(zone,session).first<{zone:string,requests:number}>()
  if(!limit)return c.body(null,401)
  if(limit.requests>20)return c.body(null,429)
  // Revocation remains possible during a pending sync.
  if(body.action==='revoke'){
    if(typeof body.id!=='string')return c.body(null,400)
    await DB.prepare("UPDATE credentials SET status='revoked' WHERE session=? AND award=? AND status='valid'")
      .bind(session,body.id).run()
    return c.json({revoked:true})
  }
  zone=limit.zone
  const row=await DB.prepare(`SELECT expires,${facts} AS starts FROM connections c
    WHERE session=? AND ${ready}`).bind(session).first<{expires:number,starts:string}>()
  if(!row)return c.body(null,409)
  const evaluated=evaluatePrivate(JSON.parse(row.starts),zone,Date.now(),body.lang==='pt-PT',(row.expires-lifetime)*1000)
  if((body.action==='issue'||body.action==='open')&&zone!==new Intl.DateTimeFormat('en',{timeZone:body.zone}).resolvedOptions().timeZone)return c.json({zone},409)
  const evidence=(a:typeof evaluated[number])=>JSON.stringify([a.days,a.goal,a.value,a.historical])
  const match=(cert:RecordRow)=>evaluated.find(a=>a.id===cert.award&&a.tier===cert.tier&&
    a.version===cert.version&&a.date===cert.earned&&evidence(a)===cert.evidence)
  const guard=`SELECT 1 FROM connections c WHERE c.session=? AND ${ready} AND ${facts}=?`
  // Owner lookup never accepts a recipient from the client. Never disclose a foreign receipt.
  if(body.action==='verify'){
    if(typeof body.code!=='string'||!/^[a-f0-9]{64}$/.test(body.code))return c.body(null,400)
    const digest=await hash('vault:'+body.code)
    const cert=await DB.prepare(`SELECT * FROM credentials WHERE session=? AND digest=? AND EXISTS (${guard})`)
      .bind(session,digest,session,row.starts).first<RecordRow>()
    if(!cert)return c.json({status:'unknown'})
    if(cert.status!=='valid')return c.json({status:cert.status})
    const award=match(cert)
    if(!award){
      await DB.prepare("UPDATE credentials SET status='corrected' WHERE session=? AND digest=? AND status='valid'")
        .bind(session,digest).run()
      return c.json({status:'corrected'})
    }
    return c.json({status:'valid',award,issued:cert.issued,zone})
  }
  if(body.action==='issue'||body.action==='open'){
    const a=evaluated.find(a=>a.id===body.id)
    if(!a||body.action==='issue'&&body.consent!==true)return c.body(null,403)
    if(body.earned!==undefined&&a.date!==body.earned)return c.body(null,409)
    if(body.action==='issue'){
      const nonce=random()
      const code=await receiptCode(cookie,nonce,a.id)
      await DB.prepare(`INSERT OR IGNORE INTO credentials(session,digest,award,tier,version,earned,evidence,nonce)
        SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (${guard})`)
        .bind(session,await hash('vault:'+code),a.id,a.tier,a.version,a.date,evidence(a),nonce,session,row.starts).run()
    }
    const active=await DB.prepare(`SELECT * FROM credentials WHERE session=? AND award=? AND tier=?
      AND status='valid' AND EXISTS (${guard})`).bind(session,a.id,a.tier,session,row.starts).first<RecordRow>()
    if(!active&&body.action==='open')return c.json({status:'unissued',zone})
    if(!active?.nonce||!match(active))return c.body(null,409)
    const code=await receiptCode(cookie,active.nonce,a.id)
    if(await hash('vault:'+code)!==active.digest)return c.body(null,409)
    return c.json({code,issued:active.issued,status:'valid',zone,award:a})
  }
  const list=await DB.prepare(`SELECT award,tier,version,earned,evidence,issued,status FROM credentials
    WHERE session=? AND status='valid'`).bind(session).all<RecordRow>()
  const changed=list.results.filter(cert=>!match(cert)).map(cert=>cert.award)
  if(changed.length){
    await DB.prepare(`UPDATE credentials SET status='corrected' WHERE session=? AND status='valid'
      AND award IN (SELECT value FROM json_each(?)) AND EXISTS (${guard})`)
      .bind(session,JSON.stringify(changed),session,row.starts).run()
  }
  const awards=evaluated.map(a=>({...a,issued:list.results.find(r=>r.award===a.id&&match(r))?.issued}))
  return c.json({awards,zone,expires:row.expires,connectedAt:row.expires-lifetime})
})
