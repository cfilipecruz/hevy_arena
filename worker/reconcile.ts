import { eligibility } from './eligibility'
import { removeConnection } from './profile'
import {pauseInvalid,pauseReads,providerDelay,readWorkout,workoutBody} from './providerDelay'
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
  events_boundary?: string|null
}

type FeedPage={page:number;page_count:number;events:unknown}

function changesFor(body:FeedPage,index:number){
  if(body?.page!==index||!Number.isSafeInteger(body.page_count)||body.page_count<0||
    !Array.isArray(body.events)||body.events.length>5||
    (body.page_count<index&&!(index===1&&body.page_count===0&&!body.events.length))||
    (!body.events.length&&body.page_count>index))return
  const rows=[]
  for(const event of body.events){
    const deleted=event?.type==='deleted'
    if(!deleted&&event?.type!=='updated')return
    const id=deleted?event.id:event.workout?.id
    const time=deleted?null:typeof event.workout?.start_time==='string'?Date.parse(event.workout.start_time):NaN
    if(typeof id!=='string'||!id||(time!==null&&!Number.isFinite(time)))return
    rows.push({id,time,eligible:deleted?null:eligibility(event.workout)})
  }
  return rows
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
  const invalid=()=>pauseInvalid(DB,active,...held)
  async function read(index:number){
    query.set('page',String(index))
    const response=await readWorkout('/events?'+query,token)
    if (response?.status === 401 || response?.status === 403) {
      return await removeConnection(env,session,row.busy_until) ? 'ended' : 'retry'
    }
    const pause=providerDelay(response)
    if (pause!==undefined) {
      await DB.prepare(pauseReads+active).bind(pause,...held).run()
    }
    if (!response?.ok) return 'retry' as const
    return await workoutBody<FeedPage>(response)??invalid()
  }
  const body=await read(page)
  if(typeof body==='string')return body
  const events = body.events
  async function rewind(){
    // The provider window moved during a paged replay. Drop only the provisional
    // rows. The last successful watermark and the committed history are preserved.
    await DB.batch([
      DB.prepare('DELETE FROM activity_changes WHERE '+owned).bind(...scope),
      DB.prepare('UPDATE connections SET events_page=1,events_boundary=NULL,events_due=unixepoch()+600 WHERE '+lease+' AND events_started=?')
        .bind(...held),
    ])
    return 'retry' as const
  }
  if(page>1&&body.page===page&&Array.isArray(events)&&!events.length&&
      Number.isSafeInteger(body.page_count)&&body.page_count>=0&&body.page_count<=page)return rewind()
  const batch = []
  const last = page >= body.page_count
  const rows=changesFor(body,page)
  if(!rows)return invalid()
  if(!last&&page>1&&Boolean(count)!==Boolean(row.events_boundary))return rewind()
  for (const {id,time,eligible} of rows) {
    // Newest-first feed. Preserve the first occurrence across page boundaries.
    batch.push(DB.prepare(
      'INSERT INTO activity_changes(session,workout,started,eligible) SELECT session,?,?,? FROM connections ' +
      'WHERE '+lease+' AND events_started=? ON CONFLICT(session,workout) DO NOTHING'
    ).bind(await hash(row.account + ':' + id), time, eligible, ...held))
  }

  const digest=(items:typeof rows,total:number)=>hash(JSON.stringify([row.account,started,total,items]))
  const current=count&&(!last||page>1)?await digest(rows,body.page_count):null
  if(page>1&&count&&row.events_boundary){
    if(current===row.events_boundary)return rewind()
    const prior=await read(page-1)
    if(typeof prior==='string')return prior
    const previous=changesFor(prior,page-1)
    if(!previous)return invalid()
    if(prior.page_count!==body.page_count||await digest(previous,prior.page_count)!==row.events_boundary)return rewind()
  }

  if (page < body.page_count) {
    batch.push(DB.prepare(
      'UPDATE connections SET events_boundary=?,events_page=events_page+1,events_due=0 WHERE '+lease+' AND events_started=? RETURNING page'
    ).bind(current,...held))
  } else {
    const expected=count?await count():undefined
    if(typeof expected==='string')return expected
    if(page>1&&Boolean(count)!==Boolean(row.events_boundary))return rewind()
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
        DB.prepare(`UPDATE connections SET events_page=1,events_started=0,events_boundary=NULL,events_since=CASE WHEN page=0 THEN ? ELSE events_since END,
          checked_at=CASE WHEN page=0 THEN checked_at ELSE unixepoch()+600 END,
          events_due=CASE WHEN page=0 THEN unixepoch()+600 ELSE 0 END
          WHERE session=? AND busy_until=? AND events_page=? AND events_started=?
          RETURNING page`).bind(started,...held))
    }else{
      batch.push(DB.prepare('UPDATE connections SET events_since=?,events_page=1,events_started=0,events_boundary=NULL,events_due=unixepoch()+600 '+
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
