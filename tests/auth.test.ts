import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterEach, expect, test, vi } from 'vitest'
import app from '../worker'
import { maintain, type Bindings } from '../worker/connection'

const origin = 'https://hevy-arena.fromfilipecruz.workers.dev'
const base = origin + '/api/auth/hevy'
const ticket = 'a'.repeat(64)
const db = new DatabaseSync(':memory:')
db.exec(readFileSync('migrations/0001_oauth_states.sql', 'utf8'))
db.exec(readFileSync('migrations/0002_connections.sql', 'utf8'))
const env = {
  ARENA_TOKEN_KEY: btoa('x'.repeat(32)),
  HEVY_CLIENT_ID: 'test', HEVY_CLIENT_SECRET: 'private',
  DB: {
    prepare(sql: string) {
      const stmt = db.prepare(sql)
      function bind(...args: string[]) {
        return {
          bind,
          run: () => ({ meta: stmt.run(...args) }),
          first: () => stmt.get(...args),
          all: () => ({ results: stmt.all(...args) }),
        }
      }
      return bind()
    },
    batch: (list: { run(): unknown }[]) => list.map(s => s.run()),
  },
} as unknown as Bindings
afterEach(() => {
  vi.unstubAllGlobals()
  db.exec('DELETE FROM oauth_states; DELETE FROM connections')
})
function start(from = origin) {
  return app.request(base + '/start', {
    method: 'POST', headers: { Origin: from, 'Content-Type': 'text/plain' }, body: ticket,
  }, env)
}
async function begin() {
  db.prepare('INSERT INTO oauth_states VALUES (?, unixepoch()+60)').run(
    'persist:' + createHash('sha256').update(ticket).digest('hex'))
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

const grant = { access_token: 'private', refresh_token: 'rotation', expires_in: 3600, user_id: 'person' }
const workout = { id: 'secret-id', start_time: '2026-10-12T10:00:00Z', title: 'private' }
async function connect() {
  const mock = vi.fn().mockResolvedValueOnce(Response.json(grant))
  vi.stubGlobal('fetch', mock)
  const finish = await begin()
  const response = await finish()
  expect(response.headers.get('location')).toBe('/#connected')
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.text()).toBe('')
  expect((await finish()).headers.get('location')).toBe('/#failed')
  expect(mock.mock.calls[0]?.[1].headers['Content-Type']).toBe('application/x-www-form-urlencoded')
  const cookie = response.headers.getSetCookie().find(s => s.startsWith('__Host-session='))!.split(';')[0]!
  const call = (action: string, from = origin) => app.request(base + '/' + action, {
    method: action === 'session' ? 'GET' : 'POST', headers: { Cookie: cookie, Origin: from },
  }, env)
  return { mock, call }
}

test('encrypted connection, isolated pagination, deduplication and cascading deletion', async () => {
  const { call, mock } = await connect()
  expect(JSON.stringify(db.prepare('SELECT * FROM connections').get())).not.toMatch(/rotation|private|person/)
  expect(await (await app.request(base + '/session', {}, env)).json()).toEqual({ connected: false })
  for (const page of [1, 2]) {
    db.exec('UPDATE connections SET checked_at=0')
    mock.mockResolvedValueOnce(Response.json({ page, page_count: 2, workouts: [workout] }))
    expect(await (await call('sync')).json()).toEqual({ status: page === 1 ? 'more' : 'complete' })
    expect(mock.mock.calls[page]?.[1].headers.Authorization).toBe('Bearer private')
  }
  expect(await (await call('session')).json()).toMatchObject({ connected: true, total: 1, page: 0 })
  expect(JSON.stringify(db.prepare('SELECT * FROM activity').all())).not.toMatch(/secret-id|private/)
  expect((await call('disconnect', 'https://example.org')).status).toBe(403)
  expect((await call('disconnect')).status).toBe(204)
  expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(0)
  expect(await (await call('session')).json()).toEqual({ connected: false })
})

test('in-flight page cannot restore deleted activity', async () => {
  const { call, mock } = await connect()
  mock.mockImplementationOnce(async () => {
    await call('disconnect')
    return Response.json({ workouts: [workout] })
  })
  await call('sync')
  expect(db.prepare('SELECT * FROM activity').all()).toHaveLength(0)
})

test('one refresh under contention and a new pair for the next renewal', async () => {
  const { call, mock } = await connect()
  db.exec('UPDATE connections SET refresh_at=0')
  mock.mockResolvedValueOnce(Response.json({ ...grant, access_token: 'new', refresh_token: 'next' }))
    .mockResolvedValueOnce(Response.json({ workouts: [] }))
  await Promise.all([call('sync'), call('sync')])
  expect(mock).toHaveBeenCalledTimes(3)
  expect(mock.mock.calls[2]?.[1].headers.Authorization).toBe('Bearer new')
  db.exec('UPDATE connections SET checked_at=0,refresh_at=0')
  mock.mockResolvedValueOnce(new Response(null, { status: 400 }))
  await maintain(env)
  expect(mock.mock.calls[3]?.[1].body).toContain('refresh_token=next')
  expect(db.prepare('SELECT * FROM connections').all()).toHaveLength(0)
})

test('expired connections and abandoned refreshes are purged', async () => {
  await connect()
  db.exec('UPDATE connections SET expires=0')
  await maintain(env)
  expect(db.prepare('SELECT * FROM connections').all()).toHaveLength(0)
  await connect()
  db.exec("UPDATE connections SET credentials=''")
  await maintain(env)
  expect(db.prepare('SELECT * FROM connections').all()).toHaveLength(0)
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

test.each([401, 403, 429, 500, 200])('workout response %i handles revocation and retries', async status => {
  const { call, mock } = await connect()
  mock.mockResolvedValueOnce(new Response('private', { status }))
  const revoked = status === 401 || status === 403
  expect(await (await call('sync')).json()).toEqual({ status: revoked ? 'ended' : 'retry' })
  expect(await (await call('session')).json()).toMatchObject({ connected: !revoked })
})

test('reconnecting the same account expires the earlier browser', async () => {
  const first = await connect()
  const second = await connect()
  expect(await (await first.call('session')).json()).toEqual({ connected: false })
  await first.call('disconnect')
  expect(await (await second.call('session')).json()).toMatchObject({ connected: true })
})
