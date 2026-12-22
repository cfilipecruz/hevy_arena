import type { D1Database } from '@cloudflare/workers-types'

export type Bindings = {
  DB: D1Database
  HEVY_CLIENT_ID: string
  HEVY_CLIENT_SECRET: string
  ARENA_TOKEN_KEY: string
}
type Tokens = { access_token: string; refresh_token: string; expires_in: number }
type Connection = {
  account: string; session: string; credentials: string; refresh_at: number; page: number
}
export const lifetime = 86400
export const now = () => Math.floor(Date.now() / 1000)
const bytes = new TextEncoder()
const hex = (b: Uint8Array) => Array.from(b, n => n.toString(16).padStart(2, '0')).join('')
export const random = () => hex(crypto.getRandomValues(new Uint8Array(32)))
export async function hash(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes.encode(value))))
}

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
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const payload = JSON.stringify({ access_token: t.access_token, refresh_token: t.refresh_token })
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: bytes.encode(session) },
    await key(env), bytes.encode(payload))
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(encrypted)))
}

async function open(env: Bindings, row: Connection) {
  const data = Uint8Array.from(atob(row.credentials), c => c.charCodeAt(0))
  const clear = await crypto.subtle.decrypt({
    name: 'AES-GCM', iv: data.slice(0, 12), additionalData: bytes.encode(row.session),
  }, await key(env), data.slice(12))
  return JSON.parse(new TextDecoder().decode(clear)) as Pick<Tokens, 'access_token' | 'refresh_token'>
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
  const encrypted = await seal(env, session, data)
  // Reauthorization replaces the previous session and cascades its private history.
  await env.DB.batch([
    env.DB.prepare('DELETE FROM connections WHERE account = ?').bind(account),
    env.DB.prepare('INSERT INTO connections(account,session,credentials,refresh_at,expires) VALUES (?,?,?,?,?)')
      .bind(account, session, encrypted, now() + data.expires_in - 60, now() + lifetime),
  ])
  return true
}

export async function erase(env: Bindings, session: string) {
  await env.DB.prepare('DELETE FROM connections WHERE session=?').bind(session).run()
}

// A lost refresh response is ambiguous. Never attempt the same single-use grant again.
async function rotate(env: Bindings, row: Connection, refresh: string) {
  try {
    const response = await exchange(env, { grant_type: 'refresh_token', refresh_token: refresh })
    const next: unknown = response.ok ? await response.json() : null
    if (!tokens(next) || next.refresh_token === refresh) throw new Error('refresh rejected')
    const result = await env.DB.prepare(
      'UPDATE connections SET credentials=?,refresh_at=? WHERE session=? AND expires>unixepoch()'
    ).bind(await seal(env, row.session, next), now() + next.expires_in - 60, row.session).run()
    if (!result.meta.changes) return null
    return next.access_token
  } catch {
    await erase(env, row.session)
    return null
  }
}

async function readPage(env: Bindings, row: Connection, token: string) {
  const response = await fetch('https://api.hevyapp.com/v1/workouts?page=' + row.page + '&pageSize=5', {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
    redirect: 'manual', signal: AbortSignal.timeout(12000),
  })
  if (response.status === 401 || response.status === 403) {
    await erase(env, row.session)
    return 'ended'
  }
  if (response.status === 429) {
    await env.DB.prepare('UPDATE connections SET checked_at=unixepoch()+600 WHERE session=?').bind(row.session).run()
    return 'retry'
  }
  if (!response.ok) return 'retry'
  const body = await response.json() as { workouts: unknown; page_count?: number; page?: number }
  const list = body?.workouts
  if (!Array.isArray(list) || list.length > 5 || (body.page !== undefined && body.page !== row.page)) return 'retry'
  const batch = []
  for (const item of list) {
    const time = Date.parse(item?.start_time)
    if (typeof item?.id !== 'string' || !item.id || !Number.isFinite(time)) return 'retry'
    batch.push(env.DB.prepare(
      'INSERT INTO activity(session,workout,started) SELECT session,?,? FROM connections WHERE session=? AND page=? ' +
      'ON CONFLICT(session,workout) DO UPDATE SET started=excluded.started'
    ).bind(await hash(row.account + ':' + item.id), time, row.session, row.page))
  }
  const more = list.length > 0 && (typeof body.page_count === 'number' ? row.page < body.page_count : list.length === 5)
  batch.push(env.DB.prepare('UPDATE connections SET page=? WHERE session=? AND page=?')
    .bind(more ? row.page + 1 : 0, row.session, row.page))
  await env.DB.batch(batch)
  return more ? 'more' : 'complete'
}

export async function sync(env: Bindings, session: string) {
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
  try {
    const saved = await open(env, row)
    let token: string | null = saved.access_token
    if (row.refresh_at <= now()) {
      // Mark the grant spent before sending, even if the Worker dies mid-request.
      const claim = await env.DB.prepare("UPDATE connections SET credentials='' WHERE session=? AND credentials=?")
        .bind(session, row.credentials).run()
      if (!claim.meta.changes) return 'ended'
      token = await rotate(env, row, saved.refresh_token)
    }
    if (!token) return 'ended'
    return row.page ? await readPage(env, row, token) : 'complete'
  } catch {
    return 'retry'
  } finally {
    await env.DB.prepare('UPDATE connections SET busy_until=0 WHERE session=?').bind(session).run()
  }
}

export async function maintain(env: Bindings) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM connections WHERE expires<=unixepoch() OR (credentials='' AND busy_until<=unixepoch())"),
    env.DB.prepare('DELETE FROM oauth_states WHERE expires_at<=unixepoch()'),
  ])
  const rows = await env.DB.prepare(
    'SELECT session FROM connections WHERE refresh_at<=unixepoch() OR page>0 ORDER BY checked_at LIMIT 2'
  ).all<{ session: string }>()
  for (const row of rows.results) await sync(env, row.session)
}
