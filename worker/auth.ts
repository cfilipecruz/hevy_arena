import {confirmed} from './medalEvidence'
import { now, random, hash, exchange, establish, erase, sync, lifetime, type Bindings } from './connection'
import { Hono } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import { vault,localCalendar } from './vault'

export const auth = new Hono<{ Bindings: Bindings & {ARENA_PRIVATE_VAULT?:string} }>()
const production = 'https://hevy-arena.fromfilipecruz.workers.dev'
const local = 'http://localhost:3000'
const callback = '/api/auth/hevy/callback'
const valid = /^[a-f0-9]{64}$/
const sessionName = (secure: boolean) => secure ? '__Host-session' : 'local-session'

auth.use('*', async (c, next) => {
  const origin = new URL(c.req.url).origin
  if (c.req.path.endsWith('/session') && !getCookie(c, sessionName(origin === production))) {
    return c.json({ connected: false })
  }
  if (origin !== production && origin !== local) return c.json({ error: 'not_found' }, 404)
  if (c.req.method === 'POST' && c.req.header('Origin') !== origin) return c.body(null, 403)
  if (c.req.path.endsWith('/disconnect') && c.env?.DB) return next()
  if (!c.env?.ARENA_TOKEN_KEY || !c.env?.HEVY_CLIENT_ID || !c.env.HEVY_CLIENT_SECRET || !c.env.DB) {
    return c.json({ error: 'unavailable' }, 503)
  }
  await next()
})

auth.route('/vault', vault)

auth.post('/start', async c => {
  const origin = new URL(c.req.url).origin
  if (c.req.header('Origin') !== origin || c.req.header('Content-Type') !== 'text/plain'
    || Number(c.req.header('Content-Length') ?? 0) > 64) return c.body(null, 403)
  const ticket = await c.req.text()
  if (!valid.test(ticket)) return c.body(null, 403)
  const state = random()
  const browser = random()
  // Atomically exchange one private test invitation for a browser-bound state.
  const result = await c.env.DB.prepare(
    'UPDATE oauth_states SET state_digest = ?, expires_at = ? WHERE state_digest = ? AND expires_at > ?'
  ).bind(await hash('persistent:' + state + browser), now() + 600, 'persist:' + await hash(ticket), now()).run()
  if (result.meta.changes !== 1) return c.body(null, 403)
  setCookie(c, origin === production ? '__Host-arena' : 'arena-local', browser, {
    httpOnly: true, secure: origin === production, sameSite: 'Lax', path: '/', maxAge: 600,
  })
  const url = new URL('https://hevy.com/oauth/authorize')
  url.search = new URLSearchParams({
    client_id: c.env.HEVY_CLIENT_ID, redirect_uri: origin + callback, state,
  }).toString()
  return c.json({ url: url.href })
})

async function checkAccess(env: Bindings, code: string, session: string) {
  const result = await exchange(env, { grant_type: 'authorization_code', code }).catch(() => null)
  if (!result) return 'failed-token-network'
  if (!result.ok) {
    const body = await result.json().catch(() => null) as { error?: unknown } | null
    if (body?.error === 'invalid_client') return 'failed-token-client'
    if (body?.error === 'invalid_grant') return 'failed-token-grant'
    return 'failed-token-' + result.status
  }
  const data = await result.json().catch(() => null)
  return await establish(env, data, session) ? 'connected' : 'failed-token-format'
}

auth.get('/callback', async c => {
  const url = new URL(c.req.url)
  const secure = url.origin === production
  const name = secure ? '__Host-arena' : 'arena-local'
  const browser = getCookie(c, name) ?? ''
  const params = url.searchParams
  const state = params.get('state') ?? ''
  const fail = () => c.redirect('/#failed', 303)
  if (!valid.test(state) || !valid.test(browser) || params.getAll('state').length !== 1) return fail()
  try {
    const result = await c.env.DB.prepare(
      'DELETE FROM oauth_states WHERE state_digest = ? AND expires_at > ?'
    ).bind(await hash('persistent:' + state + browser), now()).run()
    if (result.meta.changes !== 1) return fail()
    setCookie(c, name, '', { path: '/', httpOnly: true, secure, sameSite: 'Lax', maxAge: 0 })
    if (params.get('error') === 'access_denied') return c.redirect('/#declined', 303)
    const code = params.get('code')
    if (!code || params.has('error') || params.getAll('code').length !== 1) return c.redirect('/#failed-code', 303)
    const session = random()
    const status = await checkAccess(c.env, code, session)
    if (status === 'connected') {
      setCookie(c, sessionName(secure), session, { path: '/', httpOnly: true, secure, sameSite: 'Lax', maxAge: lifetime })
    }
    return c.redirect('/#' + status, 303)
  } catch {
    return c.redirect('/#failed-internal', 303)
  }
})

auth.get('/session', async c => {
  const cookie = getCookie(c, sessionName(new URL(c.req.url).origin === production)) ?? ''
  if (!valid.test(cookie)) return c.json({ connected: false })
  const info = await c.env.DB.prepare(
    `SELECT page,expires,(events_due<=unixepoch() OR events_started<>0) AS reconcile_due,
      (SELECT count(*) FROM activity WHERE session=c.session) AS total,
      CASE WHEN ?=1 AND page=0 AND events_due>unixepoch() AND events_started=0 AND events_since>0
        AND NOT EXISTS (SELECT 1 FROM workout_events WHERE session=c.session)
        AND NOT EXISTS (SELECT 1 FROM activity WHERE session=c.session AND eligible IS NULL)
        AND (SELECT count(*) FROM activity WHERE session=c.session AND eligible=1)<=4096
      THEN (SELECT json_group_array(started) FROM activity WHERE session=c.session AND eligible=1)
      END AS portrait
      FROM connections c WHERE session=? AND expires>unixepoch()`
  ).bind(c.req.header('X-Arena-Portrait') === '1' ? 1 : 0, await hash(cookie)).first<{ portrait: string | null; page: number; total: number; expires: number; reconcile_due: number }>()
  const portrait=info?.portrait?JSON.parse(info.portrait) as number[]:null
  const zone=c.req.header('X-Arena-Zone')
  let medals
  if(portrait&&zone&&/^[A-Za-z0-9_+./-]{1,64}$/.test(zone)){
    try{
      medals=confirmed(localCalendar(portrait,zone,Date.now()).data)
    }catch(error){if(!(error instanceof RangeError))throw error}
  }
  return c.json(info ? { connected: true, ...info, connectedAt:info.expires-lifetime,
    vault:new URL(c.req.url).origin===local||c.env.ARENA_PRIVATE_VAULT==='1', portrait,medals } : { connected: false })
})

auth.post('/sync', async c => {
  const cookie = getCookie(c, sessionName(new URL(c.req.url).origin === production)) ?? ''
  if (!valid.test(cookie)) return c.body(null, 401)
  return c.json({ status: await sync(c.env, await hash(cookie)) })
})

auth.post('/disconnect', async c => {
  const secure = new URL(c.req.url).origin === production
  const name = sessionName(secure)
  const cookie = getCookie(c, name) ?? ''
  if (valid.test(cookie)) await erase(c.env, await hash(cookie))
  setCookie(c, name, '', { path: '/', httpOnly: true, secure, sameSite: 'Lax', maxAge: 0 })
  return c.body(null, 204)
})
