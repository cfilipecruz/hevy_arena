import type { Bindings } from './connection'

export const settled = `expires>unixepoch() AND page=0 AND credentials<>'' AND busy_until<=unixepoch()
  AND events_due>unixepoch() AND events_started=0 AND events_since>0
  AND NOT EXISTS (SELECT 1 FROM workout_events WHERE session=c.session)
  AND NOT EXISTS (SELECT 1 FROM activity_changes WHERE session=c.session)
  AND NOT EXISTS (SELECT 1 FROM activity WHERE session=c.session AND eligible IS NULL)`

export const evidenceGuard = `SELECT 1 FROM connections c WHERE c.session=? AND evidence_revision=? AND ${settled}`

// Keep each result below the D1 row limit. The activity primary key supports seeking
// without an offset scan. Only the server sees the pagination key.
export async function startsFor(DB: Bindings['DB'], session: string, revision: number) {
  const starts: number[] = []
  let after = ''
  const size = 2048
  for (;;) {
    const page = await DB.prepare(
      'SELECT workout,started FROM activity WHERE session=? AND eligible=1 AND workout>? ORDER BY workout LIMIT ?'
    ).bind(session, after, size).all<{ workout: string; started: number }>()
    for (const row of page.results) starts.push(row.started)
    if (page.results.length < size) break
    after = page.results[page.results.length - 1]!.workout
  }
  const current = await DB.prepare(evidenceGuard).bind(session, revision).first()
  return current ? starts.sort((a, b) => a - b) : null
}
