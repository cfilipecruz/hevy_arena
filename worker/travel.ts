import {allowedBrowser,type TravelAccess} from './travelAccess'
import app from './index'
import {production} from './auth'
import type {Bindings} from './connection'

// Separate, inactive entry point for the reviewed private build. The pilot
// binding is deliberately unusable here. Access must also cover static assets.
type Restricted=TravelAccess&Pick<Bindings,'HEVY_CLIENT_ID'|'HEVY_CLIENT_SECRET'|'ARENA_TOKEN_KEY'> & {
  TRAVEL_DB:Bindings['DB']
  ARENA_TRAVEL_OWNER:string
  ARENA_PRIVATE_VAULT?:string
  ARENA_WELCOME?:string
  ARENA_IMPORT_AUDIT?:string
  TRAVEL_ASSETS:{fetch(request:Request):Promise<Response>}
  DB?:never
}

async function candidate(env:Restricted):Promise<Bindings|undefined>{
  if(!env?.TRAVEL_DB||'DB' in env||!env.HEVY_CLIENT_ID||!env.HEVY_CLIENT_SECRET||
    !env.ARENA_TOKEN_KEY||!/^[a-f0-9]{64}$/.test(env.ARENA_TRAVEL_OWNER))return
  // Only the isolated store has this explicit owner marker. No request or
  // scheduled job creates it. Fail closed if storage or ownership changes.
  const allowed=await env.TRAVEL_DB.prepare(`SELECT 1 FROM travel_owner
    WHERE singleton=1 AND account=? AND enabled=1
    AND NOT EXISTS(SELECT 1 FROM connections WHERE account<>?)
    AND EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='account_visits')
    AND EXISTS(SELECT 1 FROM pragma_table_info('credentials') WHERE name='connected')
    AND EXISTS(SELECT 1 FROM pragma_table_info('private_profiles') WHERE name='showcase')`)
    .bind(env.ARENA_TRAVEL_OWNER,env.ARENA_TRAVEL_OWNER).first()
  if(!allowed)return
  return {DB:env.TRAVEL_DB,ARENA_TRAVEL_OWNER:env.ARENA_TRAVEL_OWNER,
    ARENA_TOKEN_KEY:env.ARENA_TOKEN_KEY,HEVY_CLIENT_ID:env.HEVY_CLIENT_ID,HEVY_CLIENT_SECRET:env.HEVY_CLIENT_SECRET,
    ARENA_WELCOME:env.ARENA_WELCOME,ARENA_IMPORT_AUDIT:env.ARENA_IMPORT_AUDIT,
    ARENA_PRIVATE_VAULT:env.ARENA_PRIVATE_VAULT}
}

export default {
  async fetch(request:Request,env:Restricted,ctx:Parameters<typeof app.fetch>[2]){
    const deny=()=>new Response(null,{status:404,headers:{'Cache-Control':'no-store'}})
    const url=new URL(request.url)
    if(url.origin!==production)return deny()
    const provider=request.method==='POST'&&url.pathname==='/api/webhooks/hevy'
    if(!provider&&!await allowedBrowser(request,env).catch(()=>false))return deny()
    const bindings=await candidate(env).catch(()=>undefined)
    if(!bindings)return deny()
    if(url.pathname.startsWith('/api/'))return app.fetch(request,bindings,ctx)
    if(!env.TRAVEL_ASSETS||!['GET','HEAD'].includes(request.method)||url.search)return deny()
    const file=await env.TRAVEL_ASSETS.fetch(new Request(url.origin+url.pathname,{method:request.method,redirect:'manual'}))
    if(file.status!==200)return deny()
    const headers=new Headers(file.headers)
    headers.set('Cache-Control','private, no-store')
    headers.set('Referrer-Policy','no-referrer')
    headers.set('X-Content-Type-Options','nosniff')
    headers.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
    return new Response(file.body,{headers})
  },
  async scheduled(event:unknown,env:Restricted){
    const bindings=await candidate(env)
    if(!bindings)throw new Error('Restricted storage unavailable')
    await app.scheduled(event,bindings)
  }
}
