import {useEffect,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {formatted} from './journal'
import {Medal,EarnedArt,type Motif} from './Medal'
import './inspection.css'

type PublicAward={
  status:'valid';alias:string;issuer:string;issued:number;earned:number;expires:number
  tier:number;version:number;motif:Motif;art?:string;title?:string
}
type Result=PublicAward|{status:'unpublished'|'revoked'|'unknown'|'pending'|'offline'|'limited'|'failed'}

export function InspectReceipt({initial}:{initial:string}){
  const {t,i18n}=useTranslation()
  const [code,edit]=useState(initial)
  const [query,submit]=useState(initial?{code:initial}:undefined)
  const [result,set]=useState<Result>()
  const lang=i18n.language
  useEffect(()=>{
    if(!query)return
    const request=new AbortController()
    set(undefined)
    fetch('/api/certificates/check',{
      method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.any([request.signal,AbortSignal.timeout(15000)]),
      headers:{'Content-Type':'application/json'},body:JSON.stringify({code:query.code,lang})
    }).then(async response=>{
      const current:Result=response.ok?await response.json():
        {status:response.status===404?'offline':response.status===429?'limited':'failed'}
      if(!current||!['valid','unpublished','revoked','unknown','pending','offline','limited','failed'].includes(current.status))throw new Error()
      if(current.status==='valid'&&(!current.alias||!current.issuer||!current.motif||
        !Number.isInteger(current.tier)||current.tier<0||current.tier>3||
        !Number.isSafeInteger(current.earned)||!Number.isSafeInteger(current.issued)||
        !Number.isSafeInteger(current.expires)||current.expires*1000<=Date.now()))throw new Error()
      if(!request.signal.aborted)set(current)
    }).catch(()=>{if(!request.signal.aborted)set({status:'failed'})})
    return ()=>request.abort()
  },[query,lang])
  const when=(seconds:number)=>new Date(seconds*1000).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short'})
  return <section className="inspectReceipt">
    <h1>{t('lookupTitle')}</h1>
    <p>{t('lookupNotice')}</p>
    <form onSubmit={e=>{e.preventDefault();if(query&&!result)return;submit({code:code.trim().toLowerCase()})}}>
      <label>{t('lookupCode')}
        <textarea required rows={3} maxLength={64} autoComplete="off" autoCapitalize="off" spellCheck={false}
          value={code} onChange={e=>{submit(undefined);edit(e.target.value);set(undefined)}}/>
      </label>
      <button disabled={!!query&&!result||!code.trim()}>{t('lookupButton')}</button>
    </form>
    <div role="status" aria-live="polite">
      {query&&!result&&t('lookupChecking')}
      {result&&t('lookup_'+result.status)}
    </div>
    {result?.status==='valid'&&<article>
      <EarnedArt.Provider value={result.art?{[result.motif]:result.art}:{}}>
        <Medal motif={result.motif} tier={result.tier}/>
      </EarnedArt.Provider>
      <h2>{result.title??t(result.motif)}</h2>
      <p>{t(['bronze','silver','gold','legendary'][result.tier]!)} · v{result.version}</p>
      <dl>
        <dt>{t('lookupRecipient')}</dt><dd>{result.alias}</dd>
        <dt>{t('lookupIssuer')}</dt><dd>{result.issuer}</dd>
        <dt>{t('earnedDate')}</dt><dd>{formatted(result.earned,lang)}</dd>
        <dt>{t('lookupIssued')}</dt><dd>{when(result.issued)}</dd>
        <dt>{t('expiry')}</dt><dd>{when(result.expires)}</dd>
      </dl>
    </article>}
    <a href="?">{t('backArena')}</a>
  </section>
}
