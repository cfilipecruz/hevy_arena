import {useEffect,useRef,useState,type ReactNode} from 'react'
import {useTranslation} from 'react-i18next'
import type {AccountControls,AccountView} from './account'

type Identity={generation:string,revision:number}
async function request(identity:Identity,command:object,signal?:AbortSignal):Promise<AccountView|null>{
  const response=await fetch('/api/auth/hevy/progress',{
    method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',redirect:'error',
    body:JSON.stringify({...command,...identity}),signal
  })
  if(response.status===204)return null
  if(!response.ok)throw new Error('profile')
  return response.json()
}

export function AccountAccess({identity,children}:{identity:Identity,children:(account?:AccountControls)=>ReactNode}){
  const {t}=useTranslation()
  const [view,show]=useState<AccountView|null>()
  const [error,warn]=useState(false)
  const [busy,wait]=useState(false)
  const [retry,refresh]=useState(0)
  const queue=useRef(Promise.resolve())
  const revision=useRef(0)
  const abort=useRef<AbortController|undefined>(undefined)
  useEffect(()=>{
    const controller=new AbortController()
    abort.current=controller
    show(undefined)
    wait(false)
    warn(false)
    request(identity,{action:'view'},controller.signal).then(result=>{
      if(controller.signal.aborted)return
      revision.current=result?.version??0
      show(result)
    }).catch(()=>{if(!controller.signal.aborted)warn(true)})
    return ()=>controller.abort()
  },[identity.generation,identity.revision,retry])

  function submit(command:object){
    const signal=abort.current!.signal
    wait(true)
    queue.current=queue.current.then(async()=>{
      if(signal.aborted)return
      const result=await request(identity,{...command,version:revision.current},signal)
      if(signal.aborted)return
      if(command&&'action' in command&&command.action==='forget'&&result===null){
        revision.current=0
        show(null)
        return
      }
      if(!result)throw new Error('conflict')
      revision.current=result.version
      show(result)
    }).catch(()=>{
      if(!signal.aborted){
        warn(true)
        abort.current?.abort()
      }
    })
    const last=queue.current
    void last.then(()=>{if(queue.current===last&&!signal.aborted)wait(false)})
  }
  if(error)return <section role="alert">{t('accountConflict')}
    <button onClick={()=>{refresh(n=>n+1)}}>{t('retry')}</button>
    <button onClick={()=>location.reload()}>{t('accountRefresh')}</button>
  </section>
  if(view===undefined)return <p role="status">{t('sessionLoading')}</p>
  const controls:AccountControls|undefined=view?{
    view,set:(field,value)=>submit({action:'set',field,value}),
    target:a=>submit({action:'set',field:'challenge',...a})
  }:undefined
  return <>
    {view===null&&<details className="studio">
      <summary>{t('accountEnable')}</summary>
      <p>{t('accountConsent')}</p>
      <p>{t('accountPrivacy')}</p>
      <button disabled={busy} onClick={()=>submit({action:'enable',zone:Intl.DateTimeFormat().resolvedOptions().timeZone})}>{t('accountSave')}</button>
    </details>}
    {view&&<details className="studio">
      <summary>{busy?t('accountSaving'):t('accountSaved')} · {view.zone}</summary>
      <p>{t('accountConsent')}</p>
      <button disabled={busy} onClick={()=>{
        if(window.confirm(t('accountForgetConfirm')))submit({action:'forget'})
      }}>{t('accountForget')}</button>
    </details>}
    <div role="status" className="sr">{busy?t('accountSaving'):view?t('accountSaved'):''}</div>
    {children(controls)}
  </>
}
