import {confirmed} from './medalEvidence'
import {sample,examples,rehearse} from '../src/portrait'
import { Hono } from 'hono'
import { social } from './social'
import { webhook } from './webhook'
import { auth } from './auth'
import { inspectReceipt } from './inspectReceipt'
import { maintain, type Bindings } from './connection'

const app = new Hono()

app.use('*', async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store')
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'no-referrer')
})

app.get('/api/health', c => c.json({ service: 'hevy-arena', status: 'ok' }))
// Fixed built-in examples only. Never accept activity or arbitrary dates.
app.get('/api/medals/example/:name',c=>{
  const index=examples.findIndex(name=>name===c.req.param('name'))
  if(index<0)return c.notFound()
  const step=c.req.query('step')
  if(step!==undefined&&!/^[0-3]$/.test(step))return c.notFound()
  const base=sample(index)
  return c.json(confirmed(step===undefined?base:rehearse(base,Number(step))))
})
app.route('/api/webhooks/hevy', webhook)
app.route('/api/social', social)
app.route('/api/auth/hevy', auth)
app.route('/api/certificates/check', inspectReceipt)
app.notFound(c => c.json({ error: 'not_found' }, 404))
app.onError((_error, c) => c.json({ error: 'internal_error' }, 500))

export default Object.assign(app, {
  scheduled: (_event: unknown, env: Bindings) => maintain(env),
})
