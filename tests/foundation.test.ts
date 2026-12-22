import { expect, test } from 'vitest'
import app from '../worker'
import en from '../src/locales/en.json'
import pt from '../src/locales/pt-PT.json'

test('health is static and never cached', async () => {
  const response = await app.request('/api/health?code=private')
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toEqual({ service: 'hevy-arena', status: 'ok' })
})

test('unknown paths and unsupported methods fail without echoing input', async () => {
  for (const [path, method] of [['/api/auth/hevy/callback?code=private','GET'], ['/api/health','POST']] as const) {
    const response = await app.request(path, { method })
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'not_found' })
  }
})

test('Portuguese includes every English key', () => {
  expect(Object.keys(pt).sort()).toEqual(Object.keys(en).sort())
  expect(Object.values(pt).every(value => value.trim())).toBe(true)
})
