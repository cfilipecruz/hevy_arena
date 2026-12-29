import { eligibility } from './eligibility'
import { removeConnection } from './profile'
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

export async function reconcile(env: Bindings, row: Cursor, token: string,
  count?:()=>Promise<number|'ended'|'retry'>) {
  const { DB } = env
  const { session, events_page: page } = row
  const started = row.events_started || now()
  const since = row.events_since || row.expires - lifetime
  const query = new URLSearchParams({
    page: String(page), pageSize: '5', since: new Date((since - 300) * 1000).toISOString(),
  })
  // Persist the unfinished pass before I/O. A retry delay is never evidence of freshness.
  await DB.prepare('UPDATE connections SET events_started=?,events_due=unixepoch()+600 WHERE session=?')
    .bind(started, session).run()
  const response = await fetch('https://api.hevyapp.com/v1/workouts/events?' + query, {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
    redirect: 'manual', signal: AbortSignal.timeout(12000),
  })
  if (response.status === 401 || response.status === 403) {
    await removeConnection(env, session)
    return 'ended'
  }
  if (response.status === 429) {
    await DB.prepare('UPDATE connections SET checked_at=unixepoch()+600 WHERE session=?').bind(session).run()
  }
  if (!response.ok) return 'retry'
  const body = await response.json() as { page: number; page_count: number; events: unknown }
  const events = body?.events
  if(page>1&&body?.page===page&&Array.isArray(events)&&!events.length&&
      Number.isSafeInteger(body.page_count)&&body.page_count>=0&&body.page_count<=page){
    // The provider window moved during a paged replay. Drop only the provisional
    // rows. The last successful watermark and the committed history are preserved.
    await DB.batch([
      DB.prepare('DELETE FROM activity_changes WHERE session=?').bind(session),
      DB.prepare('UPDATE connections SET events_page=1,events_started=?,events_due=unixepoch()+600 WHERE session=?')
        .bind(started,session),
    ])
    return 'retry'
  }
  if (!Array.isArray(events) || events.length > 5 || body.page !== page ||
      !Number.isSafeInteger(body.page_count) || body.page_count < 0 ||
      (body.page_count < page && !(page === 1 && body.page_count === 0 && !events.length)) ||
      (!events.length && body.page_count > page)) return 'retry'

  const batch = []
  const last = page >= body.page_count
  for (const change of events) {
    const deleted = change?.type === 'deleted'
    if (!deleted && change?.type !== 'updated') return 'retry'
    const id = deleted ? change.id : change.workout?.id
    const time = deleted ? null : Date.parse(change.workout?.start_time)
    if (typeof id !== 'string' || !id || (time !== null && !Number.isFinite(time))) return 'retry'
    // Newest-first feed. Preserve the first occurrence across page boundaries.
    batch.push(DB.prepare(
      'INSERT INTO activity_changes(session,workout,started,eligible) SELECT session,?,?,? FROM connections ' +
      'WHERE session=? AND expires>unixepoch() ON CONFLICT(session,workout) DO NOTHING'
    ).bind(await hash(row.account + ':' + id), time, deleted ? null : eligibility(change.workout), session))
  }

  if (page < body.page_count) {
    batch.push(DB.prepare(
      'UPDATE connections SET events_started=?,events_page=events_page+1,events_due=0 WHERE session=?'
    ).bind(started, session))
  } else {
    const expected=count?await count():undefined
    if(typeof expected==='string')return expected
    // The D1 batch commits the snapshot, queue cleanup and watermark together.
    batch.push(
      DB.prepare('INSERT OR IGNORE INTO deleted_starts(session,workout) SELECT session,workout FROM activity_changes ' +
        'WHERE session=? AND started IS NULL').bind(session),
      DB.prepare('DELETE FROM deleted_starts WHERE session=? AND workout IN ' +
        '(SELECT workout FROM activity_changes WHERE session=? AND started IS NOT NULL)').bind(session,session),
      DB.prepare('DELETE FROM activity WHERE session=? AND workout IN ' +
        '(SELECT workout FROM activity_changes WHERE session=? AND started IS NULL)').bind(session, session),
      DB.prepare('DELETE FROM workout_events WHERE session=? AND workout IN ' +
        '(SELECT workout FROM activity_changes WHERE session=? AND started IS NULL)').bind(session, session),
      DB.prepare('INSERT INTO activity(session,workout,started,eligible) SELECT session,workout,started,eligible FROM activity_changes ' +
        'WHERE session=? AND started IS NOT NULL ON CONFLICT(session,workout) DO UPDATE SET started=excluded.started,eligible=excluded.eligible ' +
        'WHERE activity.started<>excluded.started OR activity.eligible IS NOT excluded.eligible').bind(session),
      DB.prepare('DELETE FROM activity_changes WHERE session=?').bind(session),
    )
    if(expected!==undefined){
      // Compare after applying all corrections but within the same transaction.
      // A missed change holds the old watermark and schedules a fresh audited import.
      batch.push(DB.prepare(`UPDATE connections SET events_page=1,events_started=0,
          page=CASE WHEN (SELECT count(*) FROM activity WHERE session=?)=? THEN 0 ELSE 1 END
          WHERE session=?`).bind(session,expected,session),
        DB.prepare(`UPDATE connections SET events_since=CASE WHEN page=0 THEN ? ELSE events_since END,
          checked_at=CASE WHEN page=0 THEN checked_at ELSE unixepoch()+600 END,
          events_due=CASE WHEN page=0 THEN unixepoch()+600 ELSE 0 END WHERE session=?
          RETURNING page`).bind(started,session))
    }else{
      batch.push(DB.prepare('UPDATE connections SET events_since=?,events_page=1,events_started=0,events_due=unixepoch()+600 '+
        'WHERE session=?').bind(started,session))
    }
  }
  const results=await DB.batch<{page:number}>(batch)
  if(!last)return 'more'
  if(count&&results.at(-1)?.results?.[0]?.page!==0)return 'retry'
  return 'complete'
}
