import type { D1Database } from '@cloudflare/workers-types'
import { Hono } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'

type Bindings = { DB: D1Database; HEVY_CLIENT_ID: string; HEVY_CLIENT_SECRET: string }
export const auth = new Hono<{ Bindings: Bindings }>()
const production = 'https://hevy-arena.fromfilipecruz.workers.dev'
const local = 'http://localhost:3000'
const callback = '/api/auth/hevy/callback'
const valid = /^[a-f0-9]{64}$/
const now = () => Math.floor(Date.now() / 1000)
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)))
async function hash(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))
}

auth.use('*', async (c, next) => {
  const origin = new URL(c.req.url).origin
  if (origin !== production && origin !== local) return c.json({ error: 'not_found' }, 404)
  if (!c.env?.HEVY_CLIENT_ID || !c.env.HEVY_CLIENT_SECRET || !c.env.DB) {
    return c.json({ error: 'unavailable' }, 503)
  }
  await next()
})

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
  ).bind(await hash(state + browser), now() + 600, 'invite:' + await hash(ticket), now()).run()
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

async function checkAccess(env: Bindings, code: string) {
  const exchange = await fetch('https://hevy.com/api/token', {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(12000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', code,
      client_id: env.HEVY_CLIENT_ID, client_secret: env.HEVY_CLIENT_SECRET,
    }).toString(),
  }).catch(() => null)
  if (!exchange) return 'failed-token-network'
  if (!exchange.ok) {
    const body = await exchange.json().catch(() => null) as { error?: unknown } | null
    if (body?.error === 'invalid_client') return 'failed-token-client'
    if (body?.error === 'invalid_grant') return 'failed-token-grant'
    return 'failed-token-' + exchange.status
  }
  const token = (await exchange.json().catch(() => null) as { access_token?: unknown } | null)?.access_token
  if (typeof token !== 'string' || !token) return 'failed-token-format'
  // Only test read permission. No token, profile or workout is persisted.
  const response = await fetch('https://api.hevyapp.com/v1/workouts?page=1&pageSize=1', {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
    redirect: 'manual', signal: AbortSignal.timeout(12000),
  }).catch(() => null)
  if (!response) return 'failed-workouts-network'
  if (!response.ok) return 'failed-workouts-' + response.status
  const workouts = (await response.json().catch(() => null) as { workouts?: unknown } | null)?.workouts
  return Array.isArray(workouts) ? 'verified' : 'failed-workouts-format'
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
    ).bind(await hash(state + browser), now()).run()
    if (result.meta.changes !== 1) return fail()
    setCookie(c, name, '', { path: '/', httpOnly: true, secure, sameSite: 'Lax', maxAge: 0 })
    if (params.get('error') === 'access_denied') return c.redirect('/#declined', 303)
    const code = params.get('code')
    if (!code || params.has('error') || params.getAll('code').length !== 1) return c.redirect('/#failed-code', 303)
    return c.redirect('/#' + await checkAccess(c.env, code), 303)
  } catch {
    return c.redirect('/#failed-internal', 303)
  }
})
