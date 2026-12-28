import type {D1Database} from '@cloudflare/workers-types'

// Deliberately unwired pending approval. Each invocation removes at most 50 profiles.
export async function purgeInactive(db:D1Database, days?:number){
  if(days===undefined)return 0
  if(!Number.isSafeInteger(days)||days<1||days>36500)throw new RangeError('Invalid retention days')
  const result=await db.prepare(`DELETE FROM private_progress WHERE account IN (
    SELECT account FROM private_progress WHERE last_visit>0 AND last_visit<=unixepoch()-?
    ORDER BY last_visit LIMIT 50
  )`).bind(days*86400).run()
  return result.meta.changes
}
