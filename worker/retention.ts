import type {D1Database} from '@cloudflare/workers-types'

// Deliberately unwired pending approval. Each invocation removes at most 50 profiles.
export async function purgeInactive(db:D1Database, months?:number){
  if(months===undefined)return 0
  if(!Number.isSafeInteger(months)||months<12||months>1200)throw new RangeError('Invalid retention months')
  const result=await db.prepare(`DELETE FROM private_progress WHERE account IN (
    SELECT account FROM private_progress WHERE last_visit>0 AND last_visit<=unixepoch('now',?, 'floor')
    ORDER BY last_visit LIMIT 50
  )`).bind('-'+months+' months').run()
  return result.meta.changes
}
