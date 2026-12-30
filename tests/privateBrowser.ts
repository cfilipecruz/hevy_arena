import {generateKeyPairSync,createHash,sign,randomBytes} from 'node:crypto'

// Ephemeral test-only issuer. Nothing is written to the project or the browser.
export function privateBrowser(){
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
  const kid=randomBytes(8).toString('hex')
  const sub=randomBytes(16).toString('hex')
  const iss='https://local-fixture.cloudflareaccess.com'
  const audience=randomBytes(32).toString('hex')
  const config={
    TRAVEL_ISSUER:iss,TRAVEL_AUDIENCE:audience,
    TRAVEL_SUBJECT_DIGEST:createHash('sha256').update('access:'+sub).digest('hex'),
    TRAVEL_VERIFY_KEY:{...publicKey.export({format:'jwk'}),kid}
  }
  const part=(value:object)=>Buffer.from(JSON.stringify(value)).toString('base64url')
  function assertion(fields:Record<string,unknown>={}){
    const now=Math.floor(Date.now()/1000)
    const head=part({alg:'RS256',kid})
    const data=part({sub,iss,type:'app',aud:[audience],iat:now,exp:now+600,...fields})
    const signed=head+'.'+data
    return signed+'.'+sign('RSA-SHA256',Buffer.from(signed),privateKey).toString('base64url')
  }
  return {config,assertion}
}
