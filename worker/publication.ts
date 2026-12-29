import type { Bindings } from './connection'
import { evidenceGuard } from './evidence'
import { random } from './identity'

// OAuth account digests contain only hex characters and can never match this prefix.
export function inspectionEnabled(origin:string,env:Bindings){
  return origin==='http://localhost:3000'&&env.ARENA_LOCAL_INSPECTION==='synthetic-only'
}

export async function publicationFor(env:Bindings,origin:string,session:string,digest:string,revision:number,consent:boolean){
  if(!inspectionEnabled(origin,env))return
  const {DB}=env
  const owner=await DB.prepare(`SELECT session FROM connections WHERE session=? AND account GLOB 'fixture:*'
    AND expires>unixepoch()`).bind(session).first()
  if(!owner)return
  if(consent){
    // The guest reference is unrelated to the private verification code. On withdrawal
    // the existing link stops working. A later opt-in uses a fresh reference.
    const ref=random()
    const alias='Arena-'+random().slice(0,12)
    await DB.prepare(`INSERT INTO receipt_publications(digest,lookup,alias)
      SELECT r.digest,?,coalesce((SELECT p.alias FROM receipt_publications p JOIN credentials prior
        ON prior.digest=p.digest WHERE prior.session=r.session AND p.withdrawn IS NULL LIMIT 1),?)
      FROM credentials r JOIN connections c ON c.session=r.session
      WHERE r.digest=? AND r.session=? AND r.status='valid' AND c.account GLOB 'fixture:*'
        AND EXISTS (${evidenceGuard})
      ON CONFLICT(digest) DO UPDATE SET lookup=excluded.lookup,alias=excluded.alias,
        consented=unixepoch(),withdrawn=NULL WHERE receipt_publications.withdrawn IS NOT NULL`)
      .bind(ref,alias,digest,session,session,revision).run()
  }
  const published=await DB.prepare(`SELECT lookup,alias FROM receipt_publications p JOIN credentials r ON r.digest=p.digest
    WHERE r.session=? AND p.digest=? AND p.withdrawn IS NULL AND r.status='valid' AND EXISTS (${evidenceGuard})`)
    .bind(session,digest,session,revision).first<{lookup:string,alias:string}>()
  if(!published)return {published:false}
  return {published:true,code:published.lookup,alias:published.alias}
}
