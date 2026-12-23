import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { encrypt, hash, sync, type Bindings } from './connection'

export const webhook = new Hono<{ Bindings: Bindings }>()
const id = /^[a-zA-Z0-9_-]{1,128}$/

webhook.post('/', bodyLimit({ maxSize: 4096, onError: c => c.body(null, 413) }), async c => {
  const signature = c.req.header('Hevy-Signature') ?? ''
  if (!/^sha256=[a-f0-9]{64}$/i.test(signature)) return c.body(null, 401)
  const env = c.env
  if (!env?.HEVY_CLIENT_SECRET || !env.ARENA_TOKEN_KEY || !env.DB) return c.body(null, 503)

  const raw = await c.req.arrayBuffer()
  if (raw.byteLength > 4096) return c.body(null, 413)
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.HEVY_CLIENT_SECRET),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
  const mac = Uint8Array.from(signature.slice(7).match(/../g)!, pair => parseInt(pair, 16))
  if (!await crypto.subtle.verify('HMAC', key, mac, raw)) return c.body(null, 401)

  let event
  try {
    event = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw))
  } catch {
    return c.body(null, 400)
  }
  if (event?.type !== 'workout.created') return c.body(null, 200)
  const { workoutId, userId } = event
  if (typeof workoutId !== 'string' || typeof userId !== 'string' ||
      !id.test(workoutId) || !id.test(userId)) return c.body(null, 400)

  const account = await hash('hevy:' + userId)
  const workout = await hash(account + ':' + workoutId)
  const encrypted = await encrypt(env, 'event:' + account + ':' + workout, workoutId)
  // Never acknowledge a new event before D1 accepts it. Never disclose account membership.
  const row = await env.DB.prepare(
    'INSERT INTO workout_events(session,workout,encrypted_id) ' +
    'SELECT session,?,? FROM connections c WHERE account=? AND expires>unixepoch() ' +
    'AND NOT EXISTS (SELECT 1 FROM activity a WHERE a.session=c.session AND a.workout=?) ' +
    'ON CONFLICT(session,workout) DO NOTHING RETURNING session'
  ).bind(workout, encrypted, account, workout).first<{ session: string }>()
  if (row) c.executionCtx.waitUntil(sync(env, row.session).catch(() => 'retry'))
  return c.body(null, 200)
})
