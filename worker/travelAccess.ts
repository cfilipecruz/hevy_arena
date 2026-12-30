import {hash} from './identity'

// Private candidate only. Provision the reviewed Access application independently.
// Trust a pinned verification key, never a URL or a key supplied by the request.
export type TravelAccess={
  TRAVEL_ISSUER:string
  TRAVEL_AUDIENCE:string
  TRAVEL_SUBJECT_DIGEST:string
  TRAVEL_VERIFY_KEY:JsonWebKey&{kid:string}
}

function decode(segment:string){
  if(!/^[A-Za-z0-9_-]+$/.test(segment))throw new Error('invalid assertion')
  return Uint8Array.from(atob(segment.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
}

export async function allowedBrowser(request:Request,env:TravelAccess){
  const token=request.headers.get('Cf-Access-Jwt-Assertion')
  if(!token||token.length>8192||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.TRAVEL_ISSUER)||
    !/^[a-f0-9]{64}$/.test(env.TRAVEL_AUDIENCE)||!/^[a-f0-9]{64}$/.test(env.TRAVEL_SUBJECT_DIGEST))return false
  const parts=token.split('.')
  if(parts.length!==3)return false
  const [header,data,signature]=parts as [string,string,string]
  const read=(part:string)=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode(part)))
  const algorithm=read(header)
  const pin=env.TRAVEL_VERIFY_KEY
  if(!pin||pin.kty!=='RSA'||!pin.n||decode(pin.n).length<256||!pin.kid||
    algorithm?.alg!=='RS256'||algorithm.kid!==pin.kid||algorithm.crit!==undefined)return false
  const key=await crypto.subtle.importKey('jwk',pin,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(signature),
    new TextEncoder().encode(header+'.'+data)))return false
  const claims=read(data)
  const now=Math.floor(Date.now()/1000)
  return claims?.iss===env.TRAVEL_ISSUER&&claims.type==='app'&&
    Array.isArray(claims.aud)&&claims.aud.includes(env.TRAVEL_AUDIENCE)&&
    Number.isSafeInteger(claims.exp)&&claims.exp>now&&Number.isSafeInteger(claims.iat)&&claims.iat<=now&&
    (claims.nbf===undefined||Number.isSafeInteger(claims.nbf)&&claims.nbf<=now)&&
    typeof claims.sub==='string'&&!!claims.sub&&await hash('access:'+claims.sub)===env.TRAVEL_SUBJECT_DIGEST
}
