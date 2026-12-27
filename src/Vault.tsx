import {trainingZone} from './portrait'
import {useEffect,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {encode} from 'uqr'
import {formatted} from './journal'
import './vault.css'

type Entry={id:string,tier:number,version:number,days:number,date:number,value:number,goal:number,historical:boolean,
  issued?:number,motif?:string,family?:string,title?:string,rule?:string}
type Audit={zone:string,awards:Entry[],expires:number,connectedAt:number}
const endpoint='/api/auth/hevy/vault'

export function Receipt({id,earned}:{id:string,earned:number}){
  const {t,i18n}=useTranslation()
  const [record,set]=useState<{status:string,issued?:number,code?:string,zone?:string}>()
  const [request,issue]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    set(undefined)
    async function read(){
      const result=await fetch(endpoint,{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:request?'issue':'open',consent:!!request,zone:trainingZone(),id,earned})})
      const data=await result.json().catch(()=>({}))
      if(!controller.signal.aborted)set(result.ok?data:{status:result.status===429?'limit':'unavailable',zone:data?.zone})
    }
    void read().catch(()=>{if(!controller.signal.aborted)set({status:'unavailable'})})
    return ()=>controller.abort()
  },[request,id,earned])
  return <section className="receiptCode" aria-live="polite">
    {!record?t('waiting'):record.code&&record.issued?<><b>{t('certCode')}</b>
      <code tabIndex={0}>{record.code}</code>
      <PrivateQR value={record.code}/>
      <p>{t('issuedAt')} · {new Date(record.issued*1000).toLocaleString(i18n.language,{timeZone:record.zone})} · {record.zone}</p>
      <p>{t('verifyPath')}</p></>:record.status==='unissued'?<button onClick={()=>issue(n=>n+1)}>{t('issuePrivate')}</button>:
      <p>{t(record.status==='limit'?'codeLimit':'codeRefresh')} {record.zone}</p>}
    <p>{t('codePolicy')}</p>
  </section>
}

export function Vault(){
  const {t,i18n}=useTranslation()
  const lang=i18n.language
  const label=(en:string,pt:string)=>lang==='pt-PT'?pt:en
  const [book,setBook]=useState<Audit>()
  const [error,warn]=useState('')
  const [busy,wait]=useState(false)
  const [id,choose]=useState('')
  const [code,type]=useState('')
  const [status,record]=useState('')
  const [receipt,display]=useState<Entry>()
  const [checking,check]=useState(false)
  const [shown,show]=useState(false)
  const [verifiedZone,rememberZone]=useState<string>()
  const localZone=trainingZone()
  const date=(seconds:number)=>new Date(seconds*1000).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short',timeZone:checking?verifiedZone:book?.zone})
  const name=(a:Entry)=>(a.title??t(a.motif!))+' · '+t(['bronze','silver','gold','legendary'][a.tier]!)
  const current=checking?receipt:book?.awards.find(a=>a.id===id)??book?.awards[0]
  async function run(action:'open'|'issue'|'audit'|'verify'|'revoke'){
    wait(true);warn('');record('');display(undefined);show(false)
    if(action!=='verify')type('')
    const send=async(method:string)=>{
      const result=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:method,zone:localZone,lang,
          ...(method==='verify'?{code:code.trim()}:method==='audit'?{}:{id:current?.id,consent:method==='issue'})})})
      if(!result.ok)throw result.status
      return result.json()
    }
    try{
      const data=await send(action)
      if(action==='verify'){
        record(data.status);rememberZone(data.zone)
        if(data.award)display({...data.award,issued:data.issued})
      }else if(action==='audit'){
        setBook(data);check(false)
        choose(data.awards.find((a:Entry)=>!!a.title)?.id??'')
      }else if(action==='open' && !data.code){
        warn(t('codeRefresh'))
      }else if(action==='issue'||action==='open'){
        type(data.code);show(true);check(true);display({...data.award,issued:data.issued});rememberZone(data.zone);record(data.status)
        setBook(undefined)
      }else{
        setBook(undefined);check(false);record('revoked')
      }
    }catch(cause){
      if(action==='audit')setBook(undefined)
      warn(cause===429?label('Try again in one minute.','Tenta de novo dentro de um minuto.'):
        cause===409?label('Check your locked training zone and refresh the audit after sync.','Confirma o fuso fixado e atualiza a análise após a sincronização.'):
        cause===400?label('Check the code.','Confirma o código.'):
        label('Private verification is unavailable.','A verificação privada está indisponível.'))
    }finally{wait(false)}
  }
  return <section className="vault">
    <h2>{t('verifyPage')}</h2>
    <p>{label('Only you can verify these codes. Arena confirms issuance under its rules, not physical performance. Codes expire with this connection.','Só tu podes verificar estes códigos. A Arena confirma a emissão segundo as suas regras, sem certificar o desempenho físico. Os códigos expiram com a ligação.')}</p>
    <fieldset disabled={busy}>
      <div className="pills">
        <button aria-pressed={!!book&&!checking} onClick={()=>run('audit')}>{label('Check my awards','Analisar conquistas')}</button>
        <button aria-pressed={checking} onClick={()=>{check(true);record('');display(undefined);warn('')}}>{label('Verify code','Verificar código')}</button>
      </div>
      {busy&&<p role="status">{t('waiting')}</p>}
      {error&&<p role="alert">{error}</p>}
      {checking?<form onSubmit={e=>{e.preventDefault();void run('verify')}}>
        <label>{shown?t('certCode'):label('Private code','Código privado')}
          <textarea value={code} autoComplete="off" spellCheck={false} rows={3} maxLength={64} required
            onFocus={e=>e.target.select()} onChange={e=>{type(e.target.value);show(false);display(undefined);record('')}}/></label>
        <button>{label('Check validity','Consultar validade')}</button>
      </form>:book&&<>
        <p>{book.zone} · {t('expiry')} {date(book.expires)}</p>
        {current?<label>{t('badgeLabel')}<select value={current.id} onChange={e=>choose(e.target.value)}>
          {book.awards.map(a=><option key={a.id} value={a.id}>{name(a)}</option>)}
        </select></label>:<p>{t('noResults')}</p>}
      </>}
      {shown&&code&&<PrivateQR value={code}/>}
      {status&&<p role="status">{status==='valid'?label('Valid · issued to you','Válido · emitido para ti'):
        status==='corrected'?label('Invalid after correction','Inválido após correção'):
        status==='revoked'?label('Revoked','Revogado'):label('No matching private certificate','Nenhum certificado privado encontrado')}</p>}
      {current&&<article>
        <small>{current.title?label('Discovery','Descoberta'):t('privateLabel')} · v{current.version}</small>
        <h3>{name(current)}</h3>
        <p>{current.rule??t(current.motif+'Info',{count:current.goal})} {current.family&&current.tier===3&&t('threeYears')}</p>
        <b>{t('earnedDate')} {formatted(current.date,lang)}</b>
        <p>{current.historical?label('Historical import','Histórico importado'):label('Since connecting','Desde a ligação')} · {current.value} / {current.goal}</p>
        <p>{label('Active days at unlock','Dias ativos na conquista')} · {current.days}</p>
        {current.issued?<>{!checking&&<button onClick={()=>run('open')}>{t('showCode')}</button>}<p>{label('Issued','Emitido')} · {date(current.issued)}</p>
          <button onClick={()=>{if(confirm(label('Revoke this certificate?','Revogar este certificado?')))void run('revoke')}}>{label('Revoke','Revogar')}</button></>:
          <button onClick={()=>run('issue')}>{label('Issue my private certificate','Emitir o meu certificado privado')}</button>}
      </article>}
    </fieldset>
  </section>
}

function PrivateQR({value}:{value:string}){
  const {t}=useTranslation()
  const {data}=encode(value,{ecc:'M',border:4})
  const path=data.map((row,y)=>row.map((dark,x)=>dark?`M${x} ${y}h1v1h-1z`:'').join('')).join('')
  return <details>
    <summary>{t('privateQR')}</summary>
    <svg role="img" aria-label={t('privateQR')} width="240" style={{maxWidth:'100%',height:'auto'}}
      viewBox={`0 0 ${data.length} ${data.length}`} shapeRendering="crispEdges">
      <rect width="100%" height="100%" fill="white"/>
      <path d={path} fill="black"/>
    </svg>
    <p>{t('scanPrivate')}</p>
  </details>
}
