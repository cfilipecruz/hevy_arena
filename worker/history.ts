import type { D1Database } from '@cloudflare/workers-types'

// Both queries alias the owning connection as c. Check readiness in the
// same statement that reads starts or writes a private credential.
export const historyReady = `c.expires>unixepoch() AND c.page=0 AND c.credentials<>'' AND c.busy_until<=unixepoch()
  AND c.events_due>unixepoch() AND c.events_started=0 AND c.events_since>0 AND c.events_page=1
  AND NOT EXISTS (SELECT 1 FROM workout_events WHERE session=c.session)
  AND NOT EXISTS (SELECT 1 FROM activity_changes WHERE session=c.session)
  AND NOT EXISTS (SELECT 1 FROM activity WHERE session=c.session AND eligible IS NULL)`

// Keyset reads use the (session, workout) primary key. Keep IDs inside the Worker.
// The final check rejects any intervening edit, deletion or unsettled sync.
export async function readHistory(db: D1Database, session: string) {
  const snapshot = await db.prepare(`SELECT expires,history_revision AS revision
    FROM connections c WHERE c.session=? AND ${historyReady}`)
    .bind(session).first<{expires:number, revision:number}>()
  if (!snapshot) return null

  const starts: number[] = []
  let cursor: string | undefined
  const size = 512
  for (;;) {
    const query = db.prepare(`SELECT workout,started FROM activity
      WHERE session=? AND eligible=1 ${cursor === undefined ? '' : 'AND workout>?'}
      ORDER BY workout LIMIT ?`)
    const page = cursor === undefined ? query.bind(session,size) : query.bind(session,cursor,size)
    const {results} = await page.all<{workout:string, started:number}>()
    for (const row of results) starts.push(row.started)
    if (results.length < size) break
    cursor = results[size-1]!.workout
  }
  const valid = await db.prepare(`SELECT 1 FROM connections c
    WHERE c.session=? AND c.history_revision=? AND ${historyReady}`)
    .bind(session,snapshot.revision).first()
  return valid ? {...snapshot,starts} : null
}
