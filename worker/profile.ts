import {isLanguage} from '../src/locale'
import {showcase} from './showcase'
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
  if(body.action==='saveDisplay'||body.action==='loadDisplay'){
    const save=body.action==='saveDisplay'
    if(Object.keys(body).length!==(save?3:1)||save&&(body.consent!==true||!Array.isArray(body.equipped)))return c.body(null,400)
    const result=await showcase(c.env,session,body.equipped)
    return typeof result==='number'?c.body(null,result):c.json(result)
  }
  if(body.action==='clearDisplay'){
    if(Object.keys(body).length!==1)return c.body(null,400)
    await DB.prepare(`UPDATE private_profiles SET showcase=NULL WHERE account IN (${owner})`).bind(session).run()
    return c.body(null,204)
  }
  if (body.action === 'save') {
    if (Object.keys(body).length !== 4 || body.consent !== true || typeof body.guidance !== 'boolean' ||
        !isLanguage(body.language)) return c.body(null, 400)
    const base=body.language.startsWith('pt-')?'pt-PT':'en'
    const saved = await DB.prepare(`INSERT INTO private_profiles(account,language,locale,guidance)
      SELECT account,?,?,? FROM connections WHERE session=? AND expires>unixepoch() AND credentials<>''
      ON CONFLICT(account) DO UPDATE SET language=excluded.language,locale=excluded.locale,guidance=excluded.guidance,
        consented=excluded.consented,retain_until=excluded.retain_until,
        showcase=CASE WHEN retain_until<=unixepoch() THEN NULL ELSE showcase END,
        handle=CASE WHEN retain_until<=unixepoch() THEN excluded.handle ELSE handle END
      RETURNING retain_until`).bind(base,body.language===base?null:body.language,Number(body.guidance),session).first()
    return saved ? c.body(null, 204) : c.body(null, 401)
  }
  if (Object.keys(body).length !== 1) return c.body(null, 400)
  if (body.action === 'forget') {
    await DB.prepare(`DELETE FROM private_profiles WHERE account IN (${owner})`).bind(session).run()
    return c.body(null, 204)
  }
  if (body.action !== 'read') return c.body(null, 400)
  const row = await DB.prepare(`SELECT COALESCE(locale,language) AS language,guidance,retain_until FROM connections c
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

export async function hasVisits(env:Bindings){
  return !!await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").bind('account_visits').first()
}

export async function hasReceipts(env: Bindings) {
  const found = await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").bind('retained_receipts').first()
  return !!found
}

export async function removeConnection(env: Bindings, session: string, lease?:number) {
  const { DB } = env
  // Owner disconnect is unconditional. A provider response may erase only the
  // connection it still owns when D1 begins the transaction.
  const live='session=? AND busy_until=? AND busy_until>unixepoch()'
  if (!await hasProfiles(env)) {
    const result=lease===undefined
      ? await DB.prepare('DELETE FROM connections WHERE session=?').bind(session).run()
      : await DB.prepare('DELETE FROM connections WHERE '+live).bind(session,lease).run()
    return !!result.meta.changes
  }
  // Freeze the authorization decision once. Expiration and all dependent deletes
  // roll back together if the transaction fails.
  const guard=lease===undefined?'session=?':'session=? AND busy_until=? AND expires=0'
  const args=lease===undefined?[session]:[session,lease]
  const owner='SELECT account FROM connections WHERE '+guard
  const results=await DB.batch([
    ...(lease===undefined?[]:[
      DB.prepare('UPDATE connections SET expires=0 WHERE '+live).bind(session,lease),
    ]),
    ...(await hasVisits(env)?[
      DB.prepare('DELETE FROM account_visits WHERE account IN ('+owner+')').bind(...args),
    ]:[]),
    ...(await hasReceipts(env) ? [
      DB.prepare('DELETE FROM retained_receipts WHERE account IN ('+owner+')').bind(...args),
    ] : []),
    DB.prepare('DELETE FROM private_profiles WHERE account IN ('+owner+')').bind(...args),
    DB.prepare('DELETE FROM connections WHERE '+guard).bind(...args),
  ])
  return !!results.at(-1)?.meta.changes
}
