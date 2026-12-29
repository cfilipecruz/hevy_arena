import { eligibility } from './eligibility'
import { removeConnection } from './profile'
import type { Bindings } from './connection'
import { hash, lifetime, now } from './identity'

export type Cursor = {
  busy_until: number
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
  const lease = 'session=? AND busy_until=? AND events_page=? AND page=0'
  const live = lease+' AND busy_until>unixepoch() AND expires>unixepoch()'
  const claim = [session,row.busy_until,page] as const
  const active = live+' AND events_started=?'
  const held = [...claim,started] as const
  // Keep the same cursor and lease throughout the atomic batch. Evaluate time
  // before entering it so a clock tick cannot split the change set.
  const owned = 'session=? AND EXISTS (SELECT 1 FROM connections WHERE '+lease+' AND events_started=?)'
  const scope = [session,...held] as const
  const since = row.events_since || row.expires - lifetime
  const query = new URLSearchParams({
    page: String(page), pageSize: '5', since: new Date((since - 300) * 1000).toISOString(),
  })
  // Persist the unfinished pass before I/O. A retry delay is never evidence of freshness.
  const pending=await DB.prepare('UPDATE connections SET events_started=?,events_due=unixepoch()+600 WHERE '+live+
    ' AND events_started=? RETURNING events_started').bind(started,...claim,row.events_started).first()
  if(!pending)return 'retry'
  const response = await fetch('https://api.hevyapp.com/v1/workouts/events?' + query, {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
    redirect: 'manual', signal: AbortSignal.timeout(12000),
  })
  if (response.status === 401 || response.status === 403) {
    if(!await DB.prepare('SELECT 1 FROM connections WHERE '+active).bind(...held).first())return 'retry'
    await removeConnection(env, session)
    return 'ended'
  }
  if (response.status === 429) {
    await DB.prepare('UPDATE connections SET checked_at=unixepoch()+600 WHERE '+active).bind(...held).run()
  }
  if (!response.ok) return 'retry'
  const body = await response.json() as { page: number; page_count: number; events: unknown }
  const events = body?.events
  if(page>1&&body?.page===page&&Array.isArray(events)&&!events.length&&
      Number.isSafeInteger(body.page_count)&&body.page_count>=0&&body.page_count<=page){
    // The provider window moved during a paged replay. Drop only the provisional
    // rows. The last successful watermark and the committed history are preserved.
    await DB.batch([
      DB.prepare('DELETE FROM activity_changes WHERE '+owned).bind(...scope),
      DB.prepare('UPDATE connections SET events_page=1,events_due=unixepoch()+600 WHERE '+lease+' AND events_started=?')
        .bind(...held),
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
      'WHERE '+lease+' AND events_started=? ON CONFLICT(session,workout) DO NOTHING'
    ).bind(await hash(row.account + ':' + id), time, deleted ? null : eligibility(change.workout), ...held))
  }

  if (page < body.page_count) {
    batch.push(DB.prepare(
      'UPDATE connections SET events_page=events_page+1,events_due=0 WHERE '+lease+' AND events_started=? RETURNING page'
    ).bind(...held))
  } else {
    const expected=count?await count():undefined
    if(typeof expected==='string')return expected
    // The D1 batch commits the snapshot, queue cleanup and watermark together.
    batch.push(
      DB.prepare('INSERT OR IGNORE INTO deleted_starts(session,workout) SELECT session,workout FROM activity_changes ' +
        'WHERE '+owned+' AND started IS NULL').bind(...scope),
      DB.prepare('DELETE FROM deleted_starts WHERE '+owned+' AND workout IN ' +
        '(SELECT workout FROM activity_changes WHERE session=? AND started IS NOT NULL)').bind(...scope,session),
      DB.prepare('DELETE FROM activity WHERE '+owned+' AND workout IN ' +
        '(SELECT workout FROM activity_changes WHERE session=? AND started IS NULL)').bind(...scope, session),
      DB.prepare('DELETE FROM workout_events WHERE '+owned+' AND workout IN ' +
        '(SELECT workout FROM activity_changes WHERE session=?)').bind(...scope, session),
      DB.prepare('INSERT INTO activity(session,workout,started,eligible) SELECT session,workout,started,eligible FROM activity_changes ' +
        'WHERE '+owned+' AND started IS NOT NULL ON CONFLICT(session,workout) DO UPDATE SET started=excluded.started,eligible=excluded.eligible ' +
        'WHERE activity.started<>excluded.started OR activity.eligible IS NOT excluded.eligible').bind(...scope),
      DB.prepare('DELETE FROM activity_changes WHERE '+owned).bind(...scope),
    )
    if(expected!==undefined){
      // Compare after applying all corrections but within the same transaction.
      // A missed change holds the old watermark and schedules a fresh audited import.
      batch.push(DB.prepare(`UPDATE connections SET
          page=CASE WHEN (SELECT count(*) FROM activity WHERE session=?)=? THEN 0 ELSE 1 END
          WHERE ${lease} AND events_started=?`).bind(session,expected,...held),
        DB.prepare(`UPDATE connections SET events_page=1,events_started=0,events_since=CASE WHEN page=0 THEN ? ELSE events_since END,
          checked_at=CASE WHEN page=0 THEN checked_at ELSE unixepoch()+600 END,
          events_due=CASE WHEN page=0 THEN unixepoch()+600 ELSE 0 END
          WHERE session=? AND busy_until=? AND events_page=? AND events_started=?
          RETURNING page`).bind(started,...held))
    }else{
      batch.push(DB.prepare('UPDATE connections SET events_since=?,events_page=1,events_started=0,events_due=unixepoch()+600 '+
        'WHERE '+lease+' AND events_started=? RETURNING page').bind(started,...held))
    }
  }
  if(!await DB.prepare('SELECT 1 FROM connections WHERE '+active).bind(...held).first())return 'retry'
  const results=await DB.batch<{page:number}>(batch)
  if(!results.at(-1)?.results?.length)return 'retry'
  if(!last)return 'more'
  if(count&&results.at(-1)?.results?.[0]?.page!==0)return 'retry'
  return 'complete'
}
