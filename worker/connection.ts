import { eligibility } from './eligibility'
import {pauseInvalid,pauseReads,providerDelay,readWorkout,workoutBody} from './providerDelay'
import { hasVisits, hasProfiles, hasReceipts, removeConnection } from './profile'
import { reviewReceipts } from './vault'
import { reconcile, type Cursor } from './reconcile'
import { hash, now, lifetime } from './identity'
export { hash, now, lifetime } from './identity'
import type { D1Database } from '@cloudflare/workers-types'

// Arena can count live sessions only. Hevy independently enforces its grant limit.
export const developmentLimit = 10

export type Bindings = {
  ARENA_SYNC_PILOT?:string
  ARENA_TRAVEL_OWNER?:string
  ARENA_PRIVATE_VAULT?:string
  ARENA_WELCOME?:string
  ARENA_SHOP_REVIEW?:string
  ARENA_LOCAL_INSPECTION?: string
  ARENA_LOCAL_RETENTION?: string
  ARENA_LOCAL_PROFILES?: string
  ARENA_IMPORT_AUDIT?: string
  DB: D1Database
  HEVY_CLIENT_ID: string
  HEVY_CLIENT_SECRET: string
  ARENA_TOKEN_KEY: string
}
type Tokens = { access_token: string; refresh_token: string; expires_in: number }
type Connection = Cursor & {
  import_mode?: 'direct'|'counted'|'replay'
  busy_until: number
  credentials: string; refresh_at: number; page: number
}
const bytes = new TextEncoder()
export { random } from './identity'

async function key(env: Bindings) {
  const raw = Uint8Array.from(atob(env.ARENA_TOKEN_KEY), c => c.charCodeAt(0))
  if (raw.length !== 32) throw new Error('key configuration')
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

function tokens(value: unknown): value is Tokens {
  const t = value as Partial<Tokens> | null
  return typeof t?.access_token === 'string' && !!t.access_token &&
    typeof t.refresh_token === 'string' && !!t.refresh_token &&
    typeof t.expires_in === 'number' && Number.isSafeInteger(t.expires_in) && t.expires_in > 0
}

async function seal(env: Bindings, session: string, t: Tokens) {
  return encrypt(env, session, JSON.stringify({ access_token: t.access_token, refresh_token: t.refresh_token }))
}

export async function encrypt(env: Bindings, context: string, payload: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: bytes.encode(context) },
    await key(env), bytes.encode(payload))
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(encrypted)))
}

async function open(env: Bindings, row: Connection) {
  const clear = await decrypt(env, row.session, row.credentials)
  return JSON.parse(clear) as Pick<Tokens, 'access_token' | 'refresh_token'>
}

async function decrypt(env: Bindings, context: string, value: string) {
  const data = Uint8Array.from(atob(value), c => c.charCodeAt(0))
  const clear = await crypto.subtle.decrypt({
    name: 'AES-GCM', iv: data.slice(0, 12), additionalData: bytes.encode(context),
  }, await key(env), data.slice(12))
  return new TextDecoder().decode(clear)
}

export function exchange(env: Bindings, grant: Record<string, string>) {
  return fetch('https://hevy.com/api/token', {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(12000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ ...grant, client_id: env.HEVY_CLIENT_ID, client_secret: env.HEVY_CLIENT_SECRET }).toString(),
  })
}

export async function establish(env: Bindings, data: unknown, cookie: string) {
  if (!tokens(data) || !('user_id' in data) || typeof data.user_id !== 'string' || !data.user_id) return false
  const session = await hash(cookie)
  const account = await hash('hevy:' + data.user_id)
  // A one-use invitation may be opened with a different provider account.
  // Check before sealing credentials or replacing any previous connection.
  if(env.ARENA_TRAVEL_OWNER!==undefined&&env.ARENA_TRAVEL_OWNER!==account)return false
  const encrypted = await seal(env, session, data)
  // Reauthorization replaces the previous session and cascades its private history.
  const [,inserted] = await env.DB.batch([
    env.DB.prepare('DELETE FROM connections WHERE account = ?').bind(account),
    env.DB.prepare(`INSERT INTO connections(account,session,credentials,refresh_at,expires) SELECT ?,?,?,?,?
      WHERE (SELECT COUNT(*) FROM connections WHERE expires>unixepoch()) < ?`)
      .bind(account, session, encrypted, now() + data.expires_in - 60, now() + lifetime, developmentLimit),
  ])
  return inserted!.meta.changes===1?true:'full' as const
}

export async function erase(env: Bindings, session: string) {
  await removeConnection(env, session)
}

// A lost refresh response is ambiguous. Never attempt the same single-use grant again.
async function rotate(env: Bindings, row: Connection, refresh: string) {
  try {
    const response = await exchange(env, { grant_type: 'refresh_token', refresh_token: refresh })
    const next: unknown = response.ok ? await response.json() : null
    if (!tokens(next) || next.refresh_token === refresh) throw new Error('refresh rejected')
    // Rotation may omit identity. When supplied it must belong to this original grant.
    if ('user_id' in next && (typeof next.user_id !== 'string' || !next.user_id ||
        await hash('hevy:' + next.user_id) !== row.account)) throw new Error('refresh rejected')
    const result = await env.DB.prepare(
      "UPDATE connections SET credentials=?,refresh_at=? WHERE session=? AND expires>unixepoch() "+
      "AND credentials='' AND busy_until=? AND busy_until>unixepoch()"
    ).bind(await seal(env, row.session, next), now() + next.expires_in - 60, row.session,row.busy_until).run()
    if (!result.meta.changes) return null
    return next.access_token
  } catch {
    await removeConnection(env,row.session,row.busy_until)
    return null
  }
}

const pageOwner = 'session=? AND page=? AND busy_until=? AND busy_until>unixepoch() AND expires>unixepoch()'
const pageClaim = (row:Connection) => [row.session,row.page,row.busy_until] as const

async function historyRequest(env: Bindings, row: Connection, token: string, path: string) {
  const response=await readWorkout(path,token)
  if (response?.status === 401 || response?.status === 403) {
    return await removeConnection(env,row.session,row.busy_until) ? 'ended' : 'retry'
  }
  const pause=providerDelay(response)
  if (pause!==undefined) {
    await env.DB.prepare(pauseReads+pageOwner).bind(pause,...pageClaim(row)).run()
    return 'retry'
  }
  return response?.ok ? response : 'retry'
}

async function providerCount(env: Bindings, row: Connection, token: string) {
  const response = await historyRequest(env, row, token, '/count')
  if (typeof response === 'string') return response
  const body = await workoutBody<{ workout_count?: unknown }>(response)
  const count = body?.workout_count
  if(typeof count==='number'&&Number.isSafeInteger(count)&&count>=0)return count
  return pauseInvalid(env.DB,pageOwner,...pageClaim(row))
}

type HistoryPage = { workouts: unknown; page_count?: number; page?: number }

// Commit only the observations used by Arena. Notes, titles and weight edits
// cannot change the fingerprint or cause a needless full import restart.
async function boundaryDigest(account:string,page:number,body:HistoryPage) {
  if(!Array.isArray(body.workouts)||body.workouts.length>5||
    (body.page!==undefined&&body.page!==page))return
  const rows=[]
  for(const item of body.workouts){
    const time=typeof item?.start_time==='string'?Date.parse(item.start_time):NaN
    if(typeof item?.id!=='string'||!item.id||!Number.isFinite(time))return
    rows.push([item.id,time,eligibility(item)])
  }
  return hash(JSON.stringify([account,page,body.page_count,rows]))
}

async function readPage(env: Bindings, row: Connection, token: string) {
  const { DB } = env
  const claim = pageClaim(row)
  const guard = 'EXISTS (SELECT 1 FROM connections WHERE '+pageOwner+')'
  const restart = DB.prepare('UPDATE connections SET page=1,checked_at=unixepoch()+600 WHERE '+pageOwner).bind(...claim)
  const audit = env.ARENA_IMPORT_AUDIT === '1'
  // When count access closes, restart the whole candidate with list reads only.
  // Keep the published history intact until the replacement's final page.
  if(!audit&&row.import_mode==='counted'){
    const reset=await DB.batch([
      DB.prepare("UPDATE connections SET page=1,import_mode='replay' WHERE "+pageOwner+" AND import_mode='counted' RETURNING page")
        .bind(...claim),
      DB.prepare("DELETE FROM import_starts WHERE session=? AND EXISTS (SELECT 1 FROM connections WHERE session=? "+
        "AND page=1 AND busy_until=? AND import_mode='replay')").bind(row.session,row.session,row.busy_until),
    ])
    return reset[0]?.results?.length?'more':'retry'
  }
  const staged=audit||row.import_mode==='replay'
  const batch = []
  let boundary:string|undefined
  if (audit && row.page > 1) {
    const prior = row.import_mode==='counted' ? await DB.prepare('SELECT boundary FROM import_audits WHERE session=?')
      .bind(row.session).first<{boundary:string|null}>() : null
    // Older staged pages have no comparison point. Never infer one from a new read.
    if(!prior?.boundary){
      await DB.prepare('UPDATE connections SET page=1 WHERE '+pageOwner).bind(...claim).run()
      return 'more'
    }
    boundary=prior.boundary
  }
  if (audit && row.page === 1) {
    const expected = await providerCount(env, row, token)
    if (typeof expected !== 'number') return expected
    batch.push(DB.prepare('DELETE FROM import_audits WHERE session=? AND '+guard).bind(row.session,...claim),
      DB.prepare('INSERT INTO import_audits(session,expected) SELECT session,? FROM connections WHERE '+pageOwner)
        .bind(expected, ...claim))
  }
  const response = await historyRequest(env, row, token, '?page=' + row.page + '&pageSize=5')
  if (typeof response === 'string') return response
  const invalid=()=>pauseInvalid(DB,pageOwner,...claim)
  const body = await workoutBody<HistoryPage>(response)
  const list = body?.workouts
  if (!body||!Array.isArray(list) || list.length > 5 || (body.page !== undefined && body.page !== row.page)) return invalid()
  const pages = body.page_count
  if (pages !== undefined) {
    if (!Number.isSafeInteger(pages) || pages < 0) return invalid()
    if (staged && row.page > 1 && (pages < row.page || list.length === 0)) {
      // An edit may have removed the requested tail. A retry of that cursor alone
      // could never progress. Keep the published history until a stable replacement.
      await restart.run()
      return 'retry'
    }
    if (pages === 0) {
      if (row.page !== 1 || list.length !== 0) return invalid()
    } else if (pages < row.page || (!list.length && (pages > row.page || row.page > 1))) {
      return invalid()
    }
  }
  const table = staged ? 'import_starts' : 'activity'
  const more = pages === undefined ? list.length === 5 : row.page < pages
  const ids = new Set<string>()
  if(!audit&&staged&&row.page===1){
    batch.push(DB.prepare('DELETE FROM import_starts WHERE session=? AND '+guard).bind(row.session,...claim))
  }
  for (const item of list) {
    const time = typeof item?.start_time==='string'?Date.parse(item.start_time):NaN
    if (typeof item?.id !== 'string' || !item.id || !Number.isFinite(time)) return invalid()
    const key=await hash(row.account + ':' + item.id)
    ids.add(key)
    batch.push(env.DB.prepare(
      `INSERT INTO ${table}(session,workout,started,eligible) SELECT session,?,?,? FROM connections WHERE ${pageOwner} ` +
      'ON CONFLICT(session,workout) DO UPDATE SET started=excluded.started,eligible=excluded.eligible'
    ).bind(key, time, eligibility(item), ...claim))
  }
  if(audit&&more&&ids.size){
    // Non-final pages stage and advance together. An existing key therefore
    // belongs to an earlier page, even if the provider omits the page total.
    // Page one replaces an abandoned candidate. A final page can be retried
    // after its rows were staged but before the publication transaction ran.
    const repeated=ids.size!==list.length||row.page>1&&await DB.prepare(
      'SELECT 1 FROM import_starts WHERE session=? AND workout IN ('+Array(ids.size).fill('?').join(',')+') LIMIT 1'
    ).bind(row.session,...ids).first()
    if(repeated){
      await restart.run()
      return 'retry'
    }
  }
  if(boundary){
    // Read the previous cursor *after* reading the new one. Equal totals alone
    // allow a replacement at the head to shift the boundary without a duplicate.
    const check=await historyRequest(env,row,token,'?page='+(row.page-1)+'&pageSize=5')
    if(typeof check==='string')return check
    const previous=await workoutBody<HistoryPage>(check)
    const observed=previous&&await boundaryDigest(row.account,row.page-1,previous)
    if(!observed)return invalid()
    if(observed!==boundary){
      await restart.run()
      return 'retry'
    }
  }
  if(audit&&more){
    const digest=await boundaryDigest(row.account,row.page,body)
    if(!digest)return invalid()
    batch.push(DB.prepare('UPDATE import_audits SET boundary=? WHERE session=? AND '+guard)
      .bind(digest,row.session,...claim))
  }
  if (staged && !more) {
    const finalCount = audit ? await providerCount(env, row, token) : undefined
    if (typeof finalCount === 'string') return finalCount
    if(batch.length)await DB.batch(batch)
    if(finalCount!==undefined){
      const counts = await DB.prepare('SELECT expected, (SELECT count(*) FROM import_starts WHERE session=?) AS stored ' +
        'FROM import_audits WHERE session=?').bind(row.session, row.session).first<{ expected: number; stored: number }>()
      if (!counts || counts.expected !== finalCount || counts.stored !== finalCount) {
        await restart.run()
        return 'retry'
      }
    }
    // Count-free replays use the same atomic publication but never assert parity.
    // Replay overlapping changes before exposing evidence.
    // Sample the clock once at the transaction boundary. After the cursor transition
    // D1 holds the write lock until all three snapshot statements commit or roll back.
    const snapshot = 'session=? AND EXISTS (SELECT 1 FROM connections WHERE session=? AND busy_until=? AND page=0)'
    const owner = [row.session,row.session,row.busy_until]
    const published = await DB.batch<{page:number}>([
      DB.prepare('UPDATE connections SET page=0,events_due=0 WHERE '+pageOwner+' RETURNING page').bind(...claim),
      DB.prepare('DELETE FROM activity WHERE '+snapshot).bind(...owner),
      DB.prepare('INSERT INTO activity(session,workout,started,eligible) SELECT session,workout,started,eligible FROM import_starts WHERE '+snapshot).bind(...owner),
      DB.prepare('DELETE FROM import_audits WHERE '+snapshot).bind(...owner),
    ])
    return published[0]?.results?.length ? 'complete' : 'retry'
  }
  batch.push(env.DB.prepare('UPDATE connections SET page=? WHERE '+pageOwner+' RETURNING page')
    .bind(more ? row.page + 1 : 0, ...claim))
  const result=await env.DB.batch(batch)
  if(!result.at(-1)?.results?.length)return 'retry'
  return more ? 'more' : 'complete'
}

type Pending = { workout: string; encrypted_id: string; attempts: number }

async function readEvent(env: Bindings, row: Connection, token: string, event: Pending) {
  const id = await decrypt(env, 'event:' + row.account + ':' + event.workout, event.encrypted_id)
  const lease = 'SELECT 1 FROM connections WHERE session=? AND busy_until=? AND busy_until>unixepoch() AND expires>unixepoch()'
  const owner = 'session=? AND workout=? AND encrypted_id=? AND attempts=? AND EXISTS (' + lease + ')'
  const claim = [row.session,event.workout,event.encrypted_id,event.attempts+1,row.session,row.busy_until]
  const remove = env.DB.prepare('DELETE FROM workout_events WHERE '+owner).bind(...claim)
  // Back off before I/O, including when a fetch times out or the Worker stops.
  const reserved = await env.DB.prepare(
    'UPDATE workout_events SET attempts=attempts+1,due=unixepoch()+? WHERE '+owner
  ).bind(Math.min(3600, 60 * 2 ** event.attempts),row.session,event.workout,event.encrypted_id,
    event.attempts,row.session,row.busy_until).run()
  if (!reserved.meta.changes) return 'retry'
  const response=await readWorkout('/'+encodeURIComponent(id),token)
  // An error from an obsolete request must not end or throttle the replacement claim.
  if (!response?.ok && !await env.DB.prepare('SELECT 1 FROM workout_events WHERE '+owner).bind(...claim).first()) {
    return 'retry'
  }
  if (response?.status === 401 || response?.status === 403) {
    return await removeConnection(env,row.session,row.busy_until) ? 'ended' : 'retry'
  }
  const pause=providerDelay(response)
  if (pause!==undefined) {
    await env.DB.prepare(pauseReads+'session=? AND busy_until=? AND busy_until>unixepoch() AND expires>unixepoch()')
      .bind(pause,row.session,row.busy_until).run()
    return 'retry'
  }
  if (response?.status === 404 && event.attempts >= 3) {
    await remove.run()
    return row.page ? 'more' : 'complete'
  }
  if (!response?.ok) return 'retry'
  const item = await workoutBody<{id?:string;start_time?:unknown}>(response)
  const time = typeof item?.start_time==='string'?Date.parse(item.start_time):NaN
  if (item?.id !== id || !Number.isFinite(time)) {
    return pauseInvalid(env.DB,'session=? AND EXISTS (SELECT 1 FROM workout_events WHERE '+owner+')',row.session,...claim)
  }
  // Reconciliation can consume this exact delivery while the provider read is in flight.
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO activity(session,workout,started,eligible) SELECT session,workout,?,? FROM workout_events ' +
      'WHERE '+owner+' ON CONFLICT(session,workout) DO NOTHING'
    ).bind(time, eligibility(item), ...claim),
    remove,
  ])
  return row.page ? 'more' : 'complete'
}

export async function sync(env: Bindings, session: string, scheduled = false) {
  // D1 serializes the claim across scheduled and browser requests.
  const row = await env.DB.prepare(
    'UPDATE connections SET busy_until=unixepoch()+90,checked_at=unixepoch() WHERE session=? ' +
    'AND expires>unixepoch() AND busy_until<=unixepoch() AND checked_at<unixepoch() RETURNING *'
  ).bind(session).first<Connection>()
  if (!row) {
    const status = await env.DB.prepare('SELECT checked_at FROM connections WHERE session=? AND expires>unixepoch()')
      .bind(session).first<{ checked_at: number }>()
    return !status ? 'ended' : status.checked_at > now() ? 'retry' : 'busy'
  }
  let review=false
  try {
    if (!row.credentials) {
      // Only a new claimant can reach this path. The original, spent grant is lost.
      await removeConnection(env,session,row.busy_until)
      return 'ended'
    }
    const saved = await open(env, row)
    let token: string | null = saved.access_token
    if (row.refresh_at <= now()) {
      // Mark the grant spent before sending, even if the Worker dies mid-request.
      const claim = await env.DB.prepare("UPDATE connections SET credentials='' WHERE session=? AND credentials=? "+
        "AND busy_until=? AND busy_until>unixepoch() AND expires>unixepoch()")
        .bind(session, row.credentials,row.busy_until).run()
      if (!claim.meta.changes) return 'ended'
      token = await rotate(env, row, saved.refresh_token)
      // Let the next browser request or cron tick resume the pending page.
      if (scheduled && token) return 'renewed'
    }
    if (!token) return 'ended'
    const pending = await env.DB.prepare(
      'SELECT workout,encrypted_id,attempts FROM workout_events WHERE session=? AND due<=unixepoch() ORDER BY due LIMIT 1'
    ).bind(session).first<Pending>()
    if (pending) return await readEvent(env, row, token, pending)
    if (row.page) return await readPage(env, row, token)
    if (row.events_due <= now()) {
      const state=await reconcile(env,row,token,env.ARENA_IMPORT_AUDIT==='1'
        ? ()=>providerCount(env,row,token) : undefined)
      review=state==='complete'&&env.ARENA_LOCAL_RETENTION==='1'
      return state
    }
    return row.events_started ? 'retry' : 'complete'
  } catch {
    return 'retry'
  } finally {
    await env.DB.prepare('UPDATE connections SET busy_until=0 WHERE session=? AND busy_until=?')
      .bind(session,row.busy_until).run()
    if(review)await reviewReceipts(env,session)
  }
}

export async function maintain(env: Bindings) {
  await env.DB.batch([
    ...(await hasVisits(env)?[
      env.DB.prepare("UPDATE account_visits SET snapshot=NULL WHERE snapshot IS NOT NULL AND acknowledged<(unixepoch()-2592000)*1000"),
    ]:[]),
    ...(await hasReceipts(env) ? [
      env.DB.prepare("DELETE FROM retained_receipts WHERE retain_until<=unixepoch() OR account IN (SELECT account FROM connections WHERE credentials='' AND busy_until<=unixepoch())"),
    ] : []),
    ...(await hasProfiles(env) ? [
      env.DB.prepare("DELETE FROM private_profiles WHERE retain_until<=unixepoch() OR account IN (SELECT account FROM connections WHERE credentials='' AND busy_until<=unixepoch())"),
    ] : []),
    env.DB.prepare("DELETE FROM connections WHERE expires<=unixepoch() OR (credentials='' AND busy_until<=unixepoch())"),
    env.DB.prepare('DELETE FROM oauth_states WHERE expires_at<=unixepoch()'),
  ])
  const rows = await env.DB.prepare(
    'SELECT session FROM connections c WHERE checked_at<unixepoch() AND (refresh_at<=unixepoch() OR page>0 OR events_due<=unixepoch() ' +
    'OR EXISTS (SELECT 1 FROM workout_events e WHERE e.session=c.session AND due<=unixepoch())) ' +
    'ORDER BY checked_at LIMIT 2'
  ).all<{ session: string }>()
  for (const row of rows.results) {
    if (await sync(env, row.session, true) === 'renewed') break
  }
}
