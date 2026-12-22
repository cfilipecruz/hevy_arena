import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterEach, expect, test, vi } from 'vitest'
import app from '../worker'

const origin = 'https://hevy-arena.fromfilipecruz.workers.dev'
const base = origin + '/api/auth/hevy'
const ticket = 'a'.repeat(64)
const db = new DatabaseSync(':memory:')
db.exec(readFileSync('migrations/0001_oauth_states.sql', 'utf8'))
const env = {
  HEVY_CLIENT_ID: 'test', HEVY_CLIENT_SECRET: 'private',
  DB: { prepare: (sql: string) => ({
    bind: (...args: string[]) => ({ run: () => ({ meta: db.prepare(sql).run(...args) }) }),
  }) },
}
afterEach(() => {
  vi.unstubAllGlobals()
  db.exec('DELETE FROM oauth_states')
})
function start(from = origin) {
  return app.request(base + '/start', {
    method: 'POST', headers: { Origin: from, 'Content-Type': 'text/plain' }, body: ticket,
  }, env)
}
async function begin() {
  db.prepare('INSERT INTO oauth_states VALUES (?, unixepoch()+60)').run(
    'invite:' + createHash('sha256').update(ticket).digest('hex'))
  const response = await start()
  const cookie = response.headers.get('set-cookie')!
  expect(cookie).toMatch(/HttpOnly/i)
  expect(cookie).toMatch(/Secure/i)
  const url = new URL((await response.json()).url)
  expect(url.searchParams.get('redirect_uri')).toBe(base + '/callback')
  expect(url.href).not.toContain('private')
  return (query = 'code=synthetic', browser = cookie.split(';')[0]!) =>
    app.request(base + '/callback?state=' + url.searchParams.get('state') + '&' + query,
      { headers: { Cookie: browser } }, env)
}

test('invalid invites, foreign origins, wrong browsers and expired states fail closed', async () => {
  const mock = vi.fn()
  vi.stubGlobal('fetch', mock)
  expect((await start()).status).toBe(403)
  expect((await start('https://example.org')).status).toBe(403)
  const finish = await begin()
  expect((await start()).status).toBe(403)
  expect((await finish('code=x', '__Host-arena=' + 'f'.repeat(64))).headers.get('location')).toBe('/#failed')
  db.exec('UPDATE oauth_states SET expires_at = 0')
  expect((await finish()).headers.get('location')).toBe('/#failed')
  expect(mock).not.toHaveBeenCalled()
})

test('declining consumes state without exchanging the code', async () => {
  const mock = vi.fn()
  vi.stubGlobal('fetch', mock)
  const finish = await begin()
  expect((await finish('error=access_denied')).headers.get('location')).toBe('/#declined')
  expect((await finish()).headers.get('location')).toBe('/#failed')
  expect(mock).not.toHaveBeenCalled()
})

test('only one callback can read workouts and no private data returns', async () => {
  const mock = vi.fn().mockResolvedValueOnce(Response.json({ access_token: 'private' }))
    .mockResolvedValueOnce(Response.json({ workouts: [] }))
  vi.stubGlobal('fetch', mock)
  const finish = await begin()
  const response = await finish()
  expect(response.headers.get('location')).toBe('/#verified')
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.text()).toBe('')
  expect((await finish()).headers.get('location')).toBe('/#failed')
  expect(mock).toHaveBeenCalledTimes(2)
  expect(mock.mock.calls[0]?.[1].headers['Content-Type']).toBe('application/x-www-form-urlencoded')
  expect(new URLSearchParams(mock.mock.calls[0]?.[1].body).get('code')).toBe('synthetic')
  expect(mock.mock.calls[1]?.[1].headers.Authorization).toBe('Bearer private')
})

test('upstream failures are sanitized', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('private')))
  const finish = await begin()
  expect((await finish()).headers.get('location')).toBe('/#failed-token-network')
})

test.each([
  [400, 'invalid_grant', 'token-grant'],
  [401, 'invalid_client', 'token-client'],
  [403, 'private', 'token-403'],
  [200, 'private', 'token-format'],
] as const)('sanitizes token errors for status %i', async (status, error, expected) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error }, { status })))
  const finish = await begin()
  expect((await finish()).headers.get('location')).toBe('/#failed-' + expected)
})

test.each([403, 429, 200])('isolates workout errors for status %i', async status => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({ access_token: 'private' }))
    .mockResolvedValueOnce(new Response('private', { status })))
  const finish = await begin()
  expect((await finish()).headers.get('location')).toBe('/#failed-workouts-' + (status === 200 ? 'format' : status))
})
