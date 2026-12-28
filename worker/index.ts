import { Hono } from 'hono'
import { social } from './social'
import { webhook } from './webhook'
import { auth } from './auth'
import { maintain, type Bindings } from './connection'

import {notice} from './privacy'

const app = new Hono()
for(const path of ['/privacy','/privacy/pt-PT']) app.get(path, c => {
  c.header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
  c.header('Referrer-Policy','no-referrer')
  c.header('Cache-Control','no-store')
  return c.html(notice(c.req.path.endsWith('pt-PT'),c.env as Parameters<typeof notice>[1]))
})

app.use('*', async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store')
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'no-referrer')
})

app.get('/api/health', c => c.json({ service: 'hevy-arena', status: 'ok' }))
app.route('/api/webhooks/hevy', webhook)
app.route('/api/social', social)
app.route('/api/auth/hevy', auth)
app.notFound(c => c.json({ error: 'not_found' }, 404))
app.onError((_error, c) => c.json({ error: 'internal_error' }, 500))

export default Object.assign(app, {
  scheduled: (_event: unknown, env: Bindings) => maintain(env),
})
