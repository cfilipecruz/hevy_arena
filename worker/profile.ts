import { Hono } from 'hono'
import { getCookie } from 'hono/cookie'
import type { Bindings } from './connection'
import { hash } from './identity'

// Keep this candidate local pending retention, erasure and provider review.
export const profile = new Hono<{ Bindings: Bindings }>()
profile.post('/', async c => {
  if (new URL(c.req.url).origin !== 'http://localhost:3000' || c.env.ARENA_LOCAL_PROFILES !== '1') {
    return c.body(null, 404)
  }
  const cookie = getCookie(c, 'local-session') ?? ''
  if (!/^[a-f0-9]{64}$/.test(cookie)) return c.body(null, 401)
  if (c.req.header('Content-Type') !== 'application/json' || !/^[1-9][0-9]{0,2}$/.test(c.req.header('Content-Length') ?? '')) {
    return c.body(null, 400)
  }
  const body = await c.req.json<Record<string, unknown>>().catch(() => null)
  if (!body || typeof body !== 'object') return c.body(null, 400)
  const { DB } = c.env
  const session = await hash(cookie)
  const owner = "SELECT account FROM connections WHERE session=? AND expires>unixepoch() AND credentials<>''"
  if (body.action === 'save') {
    if (Object.keys(body).length !== 4 || body.consent !== true || typeof body.guidance !== 'boolean' ||
        (body.language !== 'en' && body.language !== 'pt-PT')) return c.body(null, 400)
    const saved = await DB.prepare(`INSERT INTO private_profiles(account,language,guidance)
      SELECT account,?,? FROM connections WHERE session=? AND expires>unixepoch() AND credentials<>''
      ON CONFLICT(account) DO UPDATE SET language=excluded.language,guidance=excluded.guidance,
        consented=excluded.consented,retain_until=excluded.retain_until,
        handle=CASE WHEN retain_until<=unixepoch() THEN excluded.handle ELSE handle END
      RETURNING retain_until`).bind(body.language, Number(body.guidance), session).first()
    return saved ? c.body(null, 204) : c.body(null, 401)
  }
  if (Object.keys(body).length !== 1) return c.body(null, 400)
  if (body.action === 'forget') {
    await DB.prepare(`DELETE FROM private_profiles WHERE account IN (${owner})`).bind(session).run()
    return c.body(null, 204)
  }
  if (body.action !== 'read') return c.body(null, 400)
  const row = await DB.prepare(`SELECT language,guidance,retain_until FROM connections c
    LEFT JOIN private_profiles p ON p.account=c.account AND retain_until>unixepoch()
    WHERE session=? AND expires>unixepoch() AND credentials<>''`)
    .bind(session).first<{language: string | null; guidance: number; retain_until: number}>()
  if (!row) return c.body(null, 401)
  return c.json(row.language ? { language: row.language, guidance: !!row.guidance, until: row.retain_until } : null)
})

// Disabling new opt-ins must not disable erasure on a migrated database.
export async function hasProfiles(env: Bindings) {
  if (env.ARENA_LOCAL_PROFILES === '1') return true
  const table = await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").bind('private_profiles').first()
  return !!table
}

export async function hasReceipts(env: Bindings) {
  const found = await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").bind('retained_receipts').first()
  return !!found
}

export async function removeConnection(env: Bindings, session: string) {
  const { DB } = env
  const remove = DB.prepare('DELETE FROM connections WHERE session=?').bind(session)
  if (!await hasProfiles(env)) {
    await remove.run()
    return
  }
  await DB.batch([
    ...(await hasReceipts(env) ? [
      DB.prepare('DELETE FROM retained_receipts WHERE account IN (SELECT account FROM connections WHERE session=?)').bind(session),
    ] : []),
    DB.prepare('DELETE FROM private_profiles WHERE account IN (SELECT account FROM connections WHERE session=?)').bind(session),
    remove,
  ])
}
