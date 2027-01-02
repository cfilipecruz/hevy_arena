import {visitFor,saveVisit,visitZone,visitState} from './welcome'
import {confirmed} from './medalEvidence'
import { settled, startsFor } from './evidence'
import { profile } from './profile'
import { now, random, hash, exchange, establish, erase, sync, lifetime, type Bindings } from './connection'
import { Hono } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import { vault } from './vault'
import { localCalendar, trainingClock } from '../src/trainingCalendar'

export const auth = new Hono<{ Bindings: Bindings & {ARENA_PRIVATE_VAULT?:string} }>()
export const production = 'https://hevy-arena.fromfilipecruz.workers.dev'
const local = 'http://localhost:3000'
function reviewShop(url:string,env:{ARENA_SHOP_REVIEW?:string}){
  return new URL(url).origin===local&&env.ARENA_SHOP_REVIEW==='1'
}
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
  if(c.env?.ARENA_SYNC_PILOT==='1'&&/\/(welcome|profile|vault|logout)\/?$/.test(c.req.path))return c.body(null,404)
  // Another tab can replace the HttpOnly cookie while a private dialog is open.
  // Bind operations to the same connection that supplied the displayed evidence.
  if(c.req.method==='POST'&&!c.req.path.endsWith('/start')){
    const continuity=c.req.header('X-Arena-Continuity')
    if(c.env?.ARENA_TRAVEL_OWNER!==undefined||continuity!==undefined){
      const cookie=getCookie(c,sessionName(origin===production))??''
      if(!/^[a-f0-9]{64}$/.test(cookie))return c.body(null,401)
      if(!continuity||continuity!==await hash('refresh:'+await hash(cookie)))return c.body(null,409)
    }
  }
  if (c.req.path.endsWith('/disconnect') && c.env?.DB) return next()
  if (!c.env?.ARENA_TOKEN_KEY || !c.env?.HEVY_CLIENT_ID || !c.env.HEVY_CLIENT_SECRET || !c.env.DB) {
    return c.json({ error: 'unavailable' }, 503)
  }
  await next()
})

auth.route('/vault', vault)
auth.route('/profile', profile)

function consentScope(env:Bindings) {
  return env.ARENA_SYNC_PILOT==='1'?'sync':env.ARENA_WELCOME==='1'?'welcome':'portrait'
}

// Only disclose capabilities. Never reveal account counts, identities or grant state.
auth.get('/access', c => c.json({
  pilot:c.env.ARENA_SYNC_PILOT==='1',
  welcome:c.env.ARENA_SYNC_PILOT!=='1'&&c.env.ARENA_WELCOME==='1'
}))

auth.post('/start', async c => {
  const origin = new URL(c.req.url).origin
  if (c.req.header('Origin') !== origin || c.req.header('Content-Type') !== 'text/plain'
    || Number(c.req.header('Content-Length') ?? 0) > 64) return c.body(null, 403)
  const ticket = await c.req.text()
  if (!valid.test(ticket)) return c.body(null, 403)
  // Consent is tied to the scope shown at entry, even across a release.
  const scope=consentScope(c.env)
  const requested=c.req.header('X-Arena-Consent')
  if(requested!==scope)return c.body(null,409)
  const state = random()
  const browser = random()
  // Atomically exchange one private test invitation for a browser-bound state.
  const result = await c.env.DB.prepare(
    'UPDATE oauth_states SET state_digest = ?, expires_at = ? WHERE state_digest = ? AND expires_at > ?'
  ).bind(await hash('persistent:' + scope + ':' + state + browser), now() + 600, 'persist:' + await hash(ticket), now()).run()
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
  const established=await establish(env, data, session)
  return established==='full'?'capacity':established?'connected':'failed-token-format'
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
    const scope=consentScope(c.env)
    const result = await c.env.DB.prepare(
      'DELETE FROM oauth_states WHERE state_digest = ? AND expires_at > ?'
    ).bind(await hash('persistent:' + scope + ':' + state + browser), now()).run()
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
  const session = await hash(cookie)
  const pilot=c.env.ARENA_SYNC_PILOT==='1'
  const info = await c.env.DB.prepare(
    `SELECT page,expires,(events_due<=unixepoch() OR events_started<>0 OR next_event IS NOT NULL) AS reconcile_due,
      max(0,checked_at-unixepoch(),busy_until-unixepoch(),
        CASE WHEN page>0 THEN 0
          WHEN next_event IS NOT NULL THEN min(events_due,next_event)-unixepoch()
          WHEN events_started<>0 THEN events_due-unixepoch() ELSE 0 END) AS wait_seconds,
      (SELECT count(*) FROM activity WHERE session=c.session) AS total,
      CASE WHEN c.page=0 AND c.events_started=0 AND c.events_due>unixepoch()
        AND c.next_event IS NULL AND c.busy_until<=unixepoch()
        THEN (SELECT count(*) FROM activity WHERE session=c.session AND eligible IS NULL)
        ELSE 0 END AS unresolved,
      CASE WHEN ?=1 AND ${settled} THEN evidence_revision END AS revision
      FROM (SELECT *, (SELECT min(due) FROM workout_events WHERE session=connections.session) AS next_event
        FROM connections WHERE session=? AND expires>unixepoch() AND (credentials<>'' OR busy_until>unixepoch())) c`
  ).bind(!pilot&&c.req.header('X-Arena-Portrait') === '1' ? 1 : 0, session).first<{ revision: number | null; page: number; total: number; expires: number; reconcile_due: number }>()
  if (!info) return c.json({ connected: false })
  const { revision, ...status } = info
  if(pilot)return c.json({connected:true,pilot:true,...status,portrait:null,vault:false,preferences:false,
    continuity:await hash("refresh:"+session)})
  const vault=new URL(c.req.url).origin===local||c.env.ARENA_PRIVATE_VAULT==='1'
  const pinned=revision!==null&&vault ? await c.env.DB.prepare('SELECT zone FROM vault_limits WHERE session=?')
    .bind(session).first<{zone:string}>() : null
  const saved=revision!==null?await visitState(c.env,session):null
  const knownZone=pinned?.zone??saved?.zone??undefined
  const zone=knownZone??c.req.header('X-Arena-Zone')
  // A 204 can only reuse the requesting tab's already verified in-memory
  // result. The settled SQL predicate still runs on every conditional request.
  const instant=Date.now()
  let stamp:string|undefined
  if(revision!==null&&zone&&/^[A-Za-z0-9_+./-]{1,64}$/.test(zone)){
    try{
      const day=trainingClock(zone)(instant).day
      const fresh=!!saved?.snapshot&&saved.acknowledged>instant-30*86400000
      stamp=await hash(JSON.stringify(['portrait-v1',session,revision,day,zone,knownZone,status,
        vault,c.env.ARENA_WELCOME,saved?.version,fresh,c.env.ARENA_LOCAL_PROFILES]))
      if(c.req.header('X-Arena-Current')===stamp)return c.body(null,204)
    }catch(error){if(!(error instanceof RangeError))throw error}
  }
  const portrait = revision === null ? null : await startsFor(c.env.DB, session, revision)
  let welcome,medals
  if(portrait&&zone&&/^[A-Za-z0-9_+./-]{1,64}$/.test(zone)){
    try{
      const calendar=localCalendar(portrait,zone,instant)
      medals=confirmed(calendar.data)
      if(c.env.ARENA_WELCOME==='1'&&revision!==null){
        welcome=(await visitFor(c.env.DB,session,revision,zone,calendar,medals,saved)).view
        welcome.shop=reviewShop(c.req.url,c.env)
      }
    }catch(error){if(!(error instanceof RangeError))throw error}
  }
  return c.json({ connected: true, continuity:await hash("refresh:"+session), ...status, connectedAt:info.expires-lifetime,
    preferences:new URL(c.req.url).origin===local && c.env.ARENA_LOCAL_PROFILES==='1',
    vault, welcome,portrait,medals,zone:knownZone,
    stamp:portrait&&medals&&(portrait.at(-1)??0)<=instant?stamp:undefined })
})

auth.post('/welcome',async c=>{
  if(c.env.ARENA_WELCOME!=='1')return c.body(null,404)
  const cookie=getCookie(c,sessionName(new URL(c.req.url).origin===production))??''
  if(!valid.test(cookie))return c.body(null,401)
  if(c.req.header('Content-Type')!=='application/json'||Number(c.req.header('Content-Length')??0)>512)return c.body(null,400)
  const raw=await c.req.text()
  if(raw.length>512)return c.body(null,400)
  const body=await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null)
  if(!body||typeof body!=='object'||Array.isArray(body))return c.body(null,400)
  const session=await hash(cookie)
  const vault=new URL(c.req.url).origin===local||c.env.ARENA_PRIVATE_VAULT==='1'
  const pinned=vault?await c.env.DB.prepare('SELECT zone FROM vault_limits WHERE session=?').bind(session).first<{zone:string}>():null
  const zone=pinned?.zone??await visitZone(c.env,session)??c.req.header('X-Arena-Zone')
  if(!zone||!/^[A-Za-z0-9_+./-]{1,64}$/.test(zone))return c.body(null,400)
  try{trainingClock(zone)}catch{return c.body(null,400)}
  return c.body(null,await saveVisit(c.env,session,body,zone,reviewShop(c.req.url,c.env)))
})

auth.post('/sync', async c => {
  const cookie = getCookie(c, sessionName(new URL(c.req.url).origin === production)) ?? ''
  if (!valid.test(cookie)) return c.body(null, 401)
  return c.json({ status: await sync(c.env, await hash(cookie)) })
})

auth.post('/logout',async c=>{
  if(c.env.ARENA_WELCOME!=='1')return c.body(null,404)
  const secure=new URL(c.req.url).origin===production
  const name=sessionName(secure)
  const cookie=getCookie(c,name)??''
  if(!valid.test(cookie))return c.body(null,401)
  await c.env.DB.prepare("DELETE FROM connections WHERE session=?").bind(await hash(cookie)).run()
  setCookie(c,name,'',{path:'/',httpOnly:true,secure,sameSite:'Lax',maxAge:0})
  return c.body(null,204)
})

auth.post('/disconnect', async c => {
  const secure = new URL(c.req.url).origin === production
  const name = sessionName(secure)
  const cookie = getCookie(c, name) ?? ''
  if (valid.test(cookie)) await erase(c.env, await hash(cookie))
  setCookie(c, name, '', { path: '/', httpOnly: true, secure, sameSite: 'Lax', maxAge: 0 })
  return c.body(null, 204)
})
