import {Hono} from 'hono'
import type {Bindings} from './connection'
import {inspectionEnabled} from './publication'
import {evidenceGuard,settled,startsFor} from './evidence'
import {evaluatePrivate} from './vault'
import {illustrationURI} from './earnedArt'
import en from './earned-en.json'
import pt from './earned-pt-PT.json'

export const inspectReceipt=new Hono<{Bindings:Bindings}>()
inspectReceipt.post('/',async c=>{
  const origin=new URL(c.req.url).origin
  if(!inspectionEnabled(origin,c.env))return c.body(null,404)
  if(c.req.header('Origin')!==origin)return c.body(null,403)
  const length=Number(c.req.header('Content-Length'))
  if(c.req.header('Content-Type')!=='application/json'||!Number.isInteger(length)||length<2||length>160)return c.body(null,400)
  const {DB}=c.env
  // Single loopback budget. No IP, account or code is written to the quota.
  const quota=await DB.prepare(`INSERT INTO lookup_quota(slot,minute,requests) VALUES (?,unixepoch()/60,1)
    ON CONFLICT(slot) DO UPDATE SET requests=CASE WHEN minute=excluded.minute THEN requests+1 ELSE 1 END,
      minute=excluded.minute RETURNING requests`).bind(1).first<{requests:number}>()
  if(!quota||quota.requests>20)return c.body(null,429)
  const input=await c.req.json<Record<string,unknown>>().catch(()=>null)
  if(typeof input?.code!=='string'||!/^[a-f0-9]{64}$/.test(input.code))return c.json({status:'unknown'})
  const lookup=input.code
  const row=await DB.prepare(`SELECT r.session,r.award,r.tier,r.version,r.earned,r.issued,r.evidence,r.status,
    v.zone,c.expires,c.evidence_revision AS revision,p.alias,p.withdrawn,(${settled}) AS ready
    FROM receipt_publications p JOIN credentials r ON r.digest=p.digest
    JOIN connections c ON c.session=r.session JOIN vault_limits v ON v.session=r.session
    WHERE p.lookup=? AND c.expires>unixepoch() AND c.account GLOB 'fixture:*'`).bind(lookup)
    .first<{session:string,award:string,tier:number,version:number,earned:number,issued:number,evidence:string,
      status:string,zone:string,expires:number,revision:number,alias:string,withdrawn:number|null,ready:number}>()
  if(!row)return c.json({status:'unknown'})
  if(row.withdrawn!==null)return c.json({status:'unpublished'})
  if(row.status!=='valid')return c.json({status:'revoked'})
  if(!row.ready)return c.json({status:'pending'})
  const history=await startsFor(DB,row.session,row.revision)
  if(!history)return c.json({status:'pending'})
  const ptPT=input.lang==='pt-PT'
  const award=evaluatePrivate(history,row.zone,Date.now(),ptPT)
    .find(a=>a.id===row.award&&a.tier===row.tier&&a.version===row.version&&a.date===row.earned)
  // The import label is private and can predate a subsequent consented reauthorization.
  if(!award||JSON.stringify([award.days,award.goal,award.value])!==JSON.stringify(JSON.parse(row.evidence).slice(0,3))){
    await DB.prepare(`UPDATE credentials SET status='corrected' WHERE session=? AND status='valid'
      AND digest IN (SELECT digest FROM receipt_publications WHERE lookup=? AND withdrawn IS NULL)
      AND EXISTS (${evidenceGuard})`).bind(row.session,lookup,row.session,row.revision).run()
    return c.json({status:'revoked'})
  }
  const valid=await DB.prepare(`SELECT 1 FROM receipt_publications p JOIN credentials r ON p.digest=r.digest
    WHERE p.lookup=? AND p.withdrawn IS NULL AND r.status='valid' AND r.session=? AND EXISTS (${evidenceGuard})`)
    .bind(lookup,row.session,row.session,row.revision).first()
  if(!valid)return c.json({status:'pending'})
  const motif='motif' in award?award.motif:undefined
  const labels:Record<string,string>=ptPT?pt:en
  const title='title' in award?award.title:undefined
  return c.json({status:'valid',issuer:'Arena',alias:row.alias,tier:row.tier,version:row.version,
    earned:row.earned,issued:row.issued,expires:row.expires,motif:motif??'star',
    title:title??(motif?labels[motif]:undefined),art:motif&&labels[motif]?illustrationURI(motif):undefined})
})
