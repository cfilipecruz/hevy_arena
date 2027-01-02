import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Medal } from './Medal'

const base='/api/auth/hevy/'
type Scope='sync'|'portrait'|'welcome'

// Invitations are opaque. Pasted links must belong to this deployment.
// Never navigate to pasted text or retain it in storage.
function parseInvitation(input:string){
  const value=input.trim()
  if(/^[a-f0-9]{64}$/.test(value))return value
  const prefix=location.origin+'/#test='
  return value.startsWith(prefix)&&/^[a-f0-9]{64}$/.test(value.slice(prefix.length))?value.slice(prefix.length):''
}

export function HevyEntry({invitation,privacy}:{invitation:string,privacy:boolean}){
  const {t}=useTranslation()
  const [scope,setScope]=useState<Scope>()
  const [error,setError]=useState('')
  const [attempt,retry]=useState(0)
  const [busy,setBusy]=useState(false)
  const [pasted,paste]=useState('')
  const [consent,agree]=useState(false)
  const key=invitation||parseInvitation(pasted)
  useEffect(()=>{
    const controller=new AbortController()
    void fetch(base+'access',{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])})
      .then(async r=>{
        if(!r.ok)throw Error()
        const info=await r.json()
        if(typeof info.pilot!=='boolean'||typeof info.welcome!=='boolean')throw Error()
        if(!controller.signal.aborted)setScope(info.pilot?'sync':info.welcome?'welcome':'portrait')
      }).catch(()=>{if(!controller.signal.aborted)setError('syncProblem')})
    return ()=>controller.abort()
  },[attempt])

  async function connect(){
    if(!scope||!key||busy||!consent||privacy)return
    setBusy(true)
    setError('')
    try{
      const response=await fetch(base+'start',{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
        headers:{'Content-Type':'text/plain','X-Arena-Consent':scope},body:key})
      if(response.status===403){setError('failed');paste('');return}
      if(!response.ok)throw Error()
      const url=new URL((await response.json()).url)
      if(url.origin!=='https://hevy.com'||url.pathname!=='/oauth/authorize'||
        url.searchParams.get('redirect_uri')!==location.origin+base+'callback')throw Error()
      location.assign(url)
    }catch{
      setScope(undefined)
      agree(false)
      setError('syncProblem')
    }finally{setBusy(false)}
  }
  return <div className="entryPanel">
    <a href="./">← {t('backArena')}</a>
    <div className="entryTitle"><Medal motif="bag"/><div><small>{t('entryLabel')}</small>
      <h1>{t(privacy?'privacyLabel':'entryLink')}</h1></div></div>
    {!scope&&!error&&<p role="status">{t('sessionLoading')}</p>}
    {scope&&<>
      <strong>{t(scope==='sync'?'pilotScope':'entryResult')}</strong>
      {!privacy&&!invitation&&<label className="entryCode">{t('entryCode')}
        <input type="password" autoComplete="off" autoCapitalize="none" spellCheck={false}
          maxLength={200} value={pasted} onChange={event=>{paste(event.target.value);setError('')}}/>
        {pasted&&!key&&<span role="alert">{t('entryInvalid')}</span>}
      </label>}
      <p>{t('entryRead')}</p>
      <details open={privacy}>
        <summary>{t('privacyLabel')}</summary>
        <p>{t('entryStorage')}</p>
        {scope==='welcome'&&<p>{t('visitNotice')}</p>}
      </details>
      {!privacy&&<>
        <label className="entryConsent"><input type="checkbox" checked={consent} onChange={event=>agree(event.target.checked)}/>
          {t('entryConsent')}</label>
        <button disabled={busy||!key||!consent||!!error} onClick={connect}>{t(busy?'waiting':'connect')}</button>
      </>}
    </>}
    {error&&<p role="alert">{t(error)}</p>}
    {error&&!scope&&<button onClick={()=>{setError('');retry(n=>n+1)}}>{t('retry')}</button>}
    {error&&invitation&&scope&&<a href="?connect">{t('entryCode')}</a>}
  </div>
}
