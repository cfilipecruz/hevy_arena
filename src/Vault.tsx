import {useOwnerHeaders} from './ownerSession'
import {useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {formatted} from './journal'
import './vault.css'
import {GuestQR} from './GuestQR'

type Entry={id:string,tier:number,version:number,days:number,date:number,value:number,goal:number,historical:boolean,
  issued?:number,motif?:string,family?:string,title?:string,rule?:string}
type Audit={zone:string,awards:Entry[],expires:number,connectedAt:number}
const endpoint='/api/auth/hevy/vault'

export function Vault({awardId}:{awardId?:string}={}){
  const {t,i18n}=useTranslation()
  const ownerHeaders=useOwnerHeaders()
  const lang=i18n.language
  const [book,setBook]=useState<Audit>()
  const [error,warn]=useState('')
  const submitting=useRef(false)
  const [busy,wait]=useState(false)
  const [id,choose]=useState('')
  const [code,type]=useState('')
  const [status,record]=useState('')
  const [receipt,display]=useState<Entry>()
  const [checking,check]=useState(false)
  const [shown,show]=useState(false)
  const [copied,setCopied]=useState(false)
  const [publication,publish]=useState<{published:boolean;code?:string;alias?:string}>()
  const [linkState,setLinkState]=useState('')
  async function copyGuestLink(ref:string){
    try{
      await navigator.clipboard.writeText(location.origin+'/?verify#receipt='+ref)
      setLinkState(t('inspectionCopied'))
    }catch{setLinkState(t('inspectionManual'))}
  }
  const [retention,offer]=useState<{until?:number}>()
  const localZone=Intl.DateTimeFormat().resolvedOptions().timeZone
  const date=(seconds:number)=>new Date(seconds*1000).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short',timeZone:book?.zone})
  const name=(a:Entry)=>(a.title??t(a.motif!))+' · '+t(['bronze','silver','gold','legendary'][a.tier]!)
  const current=checking?receipt:book?.awards.find(a=>a.id===id)??book?.awards[0]
  async function copyCode(){
    try{
      await navigator.clipboard.writeText(code.trim())
      setCopied(true)
    }catch{
      warn(t('copyManually'))
    }
  }
  function download(award:Entry,issued:number,zone:string,expires:number){
    const time=(seconds:number)=>new Date(seconds*1000).toLocaleString(lang,{
      dateStyle:'long',timeStyle:'medium',timeZone:zone
    })
    const lines=[
      'Arena · '+t('privateReceipt'),name(award),'',
      t('earnedDate')+' '+formatted(award.date,lang),
      t('vault_issued')+' · '+time(issued)+' · '+zone,
      t('vault_rule')+' v'+award.version,
      t('expiry')+' '+time(expires)+' · '+zone,'',
      t('vault_privateCode'),code.trim(),'',
      t('receiptScope')
    ]
    const url=URL.createObjectURL(new Blob(['\uFEFF',lines.join('\r\n')],{type:'text/plain;charset=utf-8'}))
    const link=document.createElement('a')
    link.href=url
    link.download='arena-'+(lang.startsWith('pt-')?'certificado':'certificate')+'.txt'
    link.click()
    window.setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  async function run(action:'issue'|'audit'|'verify'|'revoke'|'download'|'retain'|'publish'|'withdraw'|'forgetCopy'){
    if(submitting.current)return
    submitting.current=true
    const signal=AbortSignal.timeout(20000)
    wait(true);warn('');record('');display(undefined);show(false)
    publish(undefined);setLinkState('')
    setCopied(false)
    offer(undefined)
    if(['issue','audit','revoke'].includes(action))type('')
    const send=async(method:string)=>{
      const result=await fetch(endpoint,{signal,method:'POST',headers:{...ownerHeaders,'Content-Type':'application/json'},
        body:JSON.stringify({action:method,zone:localZone,lang,
          ...(method==='verify'||method==='withdraw'||method==='forgetCopy'?{code:code.trim()}:method==='retain'||method==='publish'?{code:code.trim(),consent:true}:
            method==='audit'?{}:{id:current?.id,consent:method==='issue'})})})
      if(!result.ok)throw result.status
      const value=await result.json()
      if(!value||typeof value!=='object')throw new Error()
      if(method==='audit'&&(!Array.isArray(value.awards)||typeof value.zone!=='string'||!Number.isSafeInteger(value.expires)))throw new Error()
      if(method==='issue'&&(typeof value.code!=='string'||!/^[a-f0-9]{64}$/.test(value.code)))throw new Error()
      if(method==='revoke'&&value.revoked!==true)throw new Error()
      if(method==='forgetCopy'){
        if(value.status!=='copyRemoved')throw new Error()
        return value
      }
      if(!['issue','audit','revoke'].includes(method)&&
        !['unpublished','unknown','valid','corrected','revoked'].includes(value.status))throw new Error()
      if(value.status==='valid'&&(!value.award||!Number.isSafeInteger(value.issued)||
        !Number.isSafeInteger(value.expires)||value.expires*1000<=Date.now()))throw new Error()
      return value
    }
    try{
      const data=await send(action==='download'?'verify':action)
      if(action==='forgetCopy'){
        record('copyRemoved')
      }else if(action==='verify'||action==='download'||action==='retain'||action==='publish'||action==='withdraw'){
        record(data.status)
        if(data.status==='valid')publish(data.publication)
        if(data.status==='valid'&&(data.consentAvailable||data.until))offer({until:data.until})
        if(data.award)display({...data.award,issued:data.issued})
        if(action==='download'&&data.status==='valid'&&data.award&&data.expires*1000>Date.now()){
          download(data.award,data.issued,data.zone,data.expires)
        }
      }else if(action==='audit'){
        const audit:Audit=awardId?{...data,awards:data.awards.filter((a:Entry)=>a.id===awardId)}:data
        setBook(audit);check(false)
        choose(awardId??audit.awards.find(a=>!!a.title)?.id??'')
      }else if(action==='issue'){
        type(data.code);show(true);check(true)
        setBook(undefined)
      }else{
        setBook(undefined);check(false);record('revoked')
      }
    }catch(cause){
      if(action==='audit')setBook(undefined)
      warn(cause===429?t('vault_rateLimit'):
        cause===409?t('vault_refresh'):
        cause===400?t('vault_checkCode'):
        t('vault_unavailable'))
    }finally{submitting.current=false;wait(false)}
  }
  return <details className="vault" onToggle={e=>{
    if(awardId&&e.currentTarget.open&&!book&&!busy&&!checking)void run('audit')
  }}>
    <summary>{awardId?t('certificateAction'):t('vault_certificates')}</summary>
    <p>{t('privateReceiptNotice')}</p>
    <fieldset disabled={busy}>
      <div className="pills">
        <button aria-pressed={!!book&&!checking} onClick={()=>run('audit')}>{t('vault_audit')}</button>
        <button aria-pressed={checking} onClick={()=>{check(true);record('');display(undefined);warn('')}}>{t('vault_verify')}</button>
      </div>
      {busy&&<p role="status">{t('waiting')}</p>}
      {error&&<p role="alert">{error}</p>}
      {error&&!checking&&!book&&<button type="button" onClick={()=>void run('audit')}>{t('retry')}</button>}
      {checking?<form className={shown?'issuedCertificate':undefined} onSubmit={e=>{e.preventDefault();void run('verify')}}>
        <label>{shown?t('vault_saveNow'):t('vault_privateCode')}
          <textarea value={code} autoComplete="off" spellCheck={false} rows={3} maxLength={64} required
            onFocus={e=>e.target.select()} onChange={e=>{type(e.target.value);setCopied(false);show(false);display(undefined);record('');warn('');offer(undefined);publish(undefined);setLinkState('')}}/></label>
        {(shown||status==='valid')&&<button type="button" onClick={()=>void copyCode()}>{t('copyReceiptCode')}</button>}
        {copied&&<p role="status">{t('copiedReceiptCode')}</p>}
        <button>{t('vault_validity')}</button>
      </form>:book&&<>
        <p>{book.zone} · {t('expiry')} {date(book.expires)}</p>
        {current?awardId?null:<label>{t('badgeLabel')}<select value={current.id} onChange={e=>choose(e.target.value)}>
          {book.awards.map(a=><option key={a.id} value={a.id}>{name(a)}</option>)}
        </select></label>:<p>{t('noResults')}</p>}
      </>}
      {status&&<p role="status">{status==='copyRemoved'?t('visitForgotReceipt'):status==='unpublished'?t('lookup_unpublished'):status==='valid'?t('vault_valid'):
        status==='corrected'?t('vault_corrected'):
        status==='revoked'?t('vault_revoked'):t('vault_missing')}</p>}
      {current&&<article>
        <h3>{name(current)}</h3>
        <p>{current.rule??t(current.motif+'Info',{count:current.goal})} {current.family&&current.tier===3&&t('threeYears')}</p>
        <b>{t('earnedDate')} {formatted(current.date,lang)}</b>
        <details>
          <summary>{t('awardHistory')}</summary>
          <small>{current.title?t('vault_discovery'):t('privateLabel')} · v{current.version}</small>
          <p>{current.historical?t('vault_historical'):t('vault_since')} · {current.value} / {current.goal}</p>
          <p>{t('vault_days')} · {current.days}</p>
          {current.issued&&<p>{t('vault_issued')} · {date(current.issued)}</p>}
        </details>
        {checking&&status==='valid'&&<button type="button" onClick={()=>void run('download')}>{t('downloadReceipt')}</button>}
        {checking&&status==='valid'&&publication&&<section>
          <h4>{t('inspectionTitle')}</h4>
          {publication.published&&publication.code?<><p>{publication.alias}</p>
            <p className="publicCode">{publication.code}</p>
            <button type="button" onClick={()=>void copyGuestLink(publication.code!)}>{t('inspectionCopy')}</button>
            <GuestQR key={publication.code} reference={publication.code}/>
            {linkState&&<p role="status">{linkState}</p>}
            <button type="button" onClick={()=>void run('withdraw')}>{t('inspectionWithdraw')}</button>
          </>:<><p>{t('inspectionConsent')}</p>
            <button type="button" onClick={()=>void run('publish')}>{t('inspectionPublish')}</button></>}
        </section>}
        {checking&&status==='valid'&&retention&&(retention.until?
          <><p role="status">{t('retainedReceipt',{date:date(retention.until)})}</p>
            <button type="button" className="link" onClick={()=>void run('forgetCopy')}>{t('visitForgetReceipt')}</button></>:
          <><p>{t('retentionScope')}</p>
            <button type="button" onClick={()=>void run('retain')}>{t('retainReceipt')}</button></>)}
        {current.issued?
          <button onClick={()=>{if(confirm(t('vault_confirm')))void run('revoke')}}>{t('vault_revoke')}</button> :
          <button onClick={()=>run('issue')}>{t('vault_issue')}</button>}
      </article>}
    </fieldset>
  </details>
}
