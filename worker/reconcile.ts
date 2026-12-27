import { eligibility } from './eligibility'
import type { Bindings } from './connection'
import { hash, lifetime, now } from './identity'

export type Cursor = {
  session: string
  account: string
  expires: number
  events_since: number
  events_page: number
  events_started: number
  events_due: number
}

// Both Hevy feeds use one-based pages. Only the first page of an empty
// collection can legitimately contain no items (zero or one page reported).
export function validPage(body: { page: number; page_count: number }, page: number, size: number) {
  if (!Number.isSafeInteger(page) || page < 1 || body.page !== page || size > 5 ||
      !Number.isSafeInteger(body.page_count) || body.page_count < 0) return false
  return size === 0 ? page === 1 && body.page_count <= 1 : page <= body.page_count
}

export async function reconcile(env: Bindings, row: Cursor, token: string) {
  const { DB } = env
  const { session, events_page: page } = row
  const started = page === 1 ? now() : row.events_started
  if (!started) return 'retry'
  const since = row.events_since || row.expires - lifetime
  const query = new URLSearchParams({
    page: String(page), pageSize: '5', since: new Date((since - 300) * 1000).toISOString(),
  })
  // The due time is also a retry throttle. Mark this snapshot incomplete
  // before I/O so even a failed first page cannot look like a fresh check.
  const attempt = await DB.prepare(
    'UPDATE connections SET events_started=?,events_due=unixepoch()+600 ' +
    'WHERE session=? AND expires>unixepoch() AND events_page=? AND events_since=?'
  ).bind(started, session, page, row.events_since).run()
  if (!attempt.meta.changes) return 'ended'
  const response = await fetch('https://api.hevyapp.com/v1/workouts/events?' + query, {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
    redirect: 'manual', signal: AbortSignal.timeout(12000),
  })
  if (response.status === 401) {
    await DB.prepare('DELETE FROM connections WHERE session=?').bind(session).run()
    return 'ended'
  }
  if (response.status === 429) {
    await DB.prepare('UPDATE connections SET checked_at=unixepoch()+600 WHERE session=?').bind(session).run()
  }
  if (!response.ok) return 'retry'
  const body = await response.json() as { page: number; page_count: number; events: unknown }
  const events = body?.events
  if (!Array.isArray(events) || !validPage(body, page, events.length)) return 'retry'

  const batch = []
  for (const change of events) {
    const deleted = change?.type === 'deleted'
    if (!deleted && change?.type !== 'updated') return 'retry'
    const id = deleted ? change.id : change.workout?.id
    if (!deleted && typeof change.workout?.start_time !== 'string') return 'retry'
    const time = deleted ? null : Date.parse(change.workout.start_time)
    if (typeof id !== 'string' || !id.trim() || (time !== null && !Number.isFinite(time))) return 'retry'
    // Newest-first feed. Preserve the first occurrence across page boundaries.
    batch.push(DB.prepare(
      'INSERT INTO activity_changes(session,workout,started,eligible) SELECT session,?,?,? FROM connections ' +
      'WHERE session=? AND expires>unixepoch() ON CONFLICT(session,workout) DO NOTHING'
    ).bind(await hash(row.account + ':' + id), time, deleted ? null : eligibility(change.workout), session))
  }

  if (page < body.page_count) {
    batch.push(DB.prepare(
      'UPDATE connections SET events_page=events_page+1,events_due=0 WHERE session=?'
    ).bind(session))
  } else {
    // The D1 batch commits the snapshot, queue cleanup and watermark together.
    batch.push(
      DB.prepare('DELETE FROM activity WHERE session=? AND workout IN ' +
        '(SELECT workout FROM activity_changes WHERE session=? AND started IS NULL)').bind(session, session),
      DB.prepare('DELETE FROM workout_events WHERE session=? AND workout IN ' +
        '(SELECT workout FROM activity_changes WHERE session=? AND started IS NULL)').bind(session, session),
      DB.prepare('INSERT INTO activity(session,workout,started,eligible) SELECT session,workout,started,eligible FROM activity_changes ' +
        'WHERE session=? AND started IS NOT NULL ON CONFLICT(session,workout) DO UPDATE SET started=excluded.started,eligible=excluded.eligible ' +
        'WHERE activity.started<>excluded.started OR activity.eligible IS NOT excluded.eligible').bind(session),
      DB.prepare('DELETE FROM activity_changes WHERE session=?').bind(session),
      DB.prepare('UPDATE connections SET events_since=?,events_page=1,events_started=0,events_due=unixepoch()+600 ' +
        'WHERE session=?').bind(started, session),
    )
  }
  await DB.batch(batch)
  return page < body.page_count ? 'more' : 'complete'
}
