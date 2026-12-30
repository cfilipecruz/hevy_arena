import {useOwnerHeaders} from './ownerSession'
import {useOwnerChanges} from './profileChanges'
import {useRetention} from './useRetention'
import {useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import type {Display} from './Player'

type Action='saveDisplay'|'loadDisplay'|'clearDisplay'
type Status='savedPrefs'|'visitApplied'|'visitCleaned'|'removedPrefs'|'visitNoItems'|'visitOptIn'|'visitPending'|'visitFailed'

export function OwnerShowcase({display}:{display:Display}){
  const {t,i18n}=useTranslation()
  const ownerHeaders=useOwnerHeaders()
  const [expiry,expires]=useState<number>()
  const [status,notify]=useState<Status>()
  const [busy,wait]=useState<Action>()
  const lock=useRef(false)
  const [retry,last]=useState<Action>()
  const revision=useRef(0)
  useOwnerChanges(()=>{
    revision.current++
    expires(undefined)
    notify(undefined)
    last(undefined)
  })
  useRetention(expiry,()=>{
    expires(undefined)
    notify('visitNoItems')
  })
  async function submit(action:Action){
    if(lock.current)return
    const generation=revision.current
    lock.current=true
    wait(action)
    notify(undefined)
    expires(undefined)
    last(undefined)
    try{
      const payload=action==='saveDisplay'?{action,consent:true,equipped:display.selection}:{action}
      const response=await fetch('/api/auth/hevy/profile',{method:'POST',
        signal:AbortSignal.timeout(15000),headers:{...ownerHeaders,'Content-Type':'application/json'},
        body:JSON.stringify(payload)})
      if(generation!==revision.current)return
      if(response.status===403){notify('visitOptIn');return}
      if(response.status===404&&action==='loadDisplay'){notify('visitNoItems');return}
      if(response.status===409){notify('visitPending');last(action);return}
      if(action==='clearDisplay'){
        if(response.status!==204)throw new Error()
        notify('removedPrefs')
        return
      }
      if(response.status!==200)throw new Error()
      const {equipped,corrected,until}=await response.json()
      if(generation!==revision.current)return
      if(!Array.isArray(equipped)||equipped.length!==5||
        !equipped.every(value=>typeof value==='string')||typeof corrected!=='boolean')throw new Error()
      if(!Number.isSafeInteger(until)||until*1000<=Date.now())throw new Error()
      if(action==='saveDisplay'){
        if(JSON.stringify(equipped)!==JSON.stringify(payload.equipped))throw new Error()
        notify('savedPrefs')
      }else{
        display.restore(equipped)
        notify(corrected?'visitCleaned':'visitApplied')
      }
      expires(until)
    }catch{if(generation!==revision.current)return;notify('visitFailed');last(action==='saveDisplay'?'loadDisplay':action)}
    finally{lock.current=false;wait(undefined)}
  }
  return <fieldset disabled={!!busy} className="customize">
    <legend>{t('visitCase')}</legend>
    <p>{t('visitConsent')}</p>
    <button onClick={()=>void submit('saveDisplay')}>{t('visitEquip')}</button>
    <button className="link" onClick={()=>void submit('loadDisplay')}>{t('visitRestore')}</button>
    <button className="link" onClick={()=>void submit('clearDisplay')}>{t('visitClear')}</button>
    {busy&&<p role="status">{t(busy==='saveDisplay'?'visitSaving':busy==='clearDisplay'?'visitRemoving':'sessionLoading')}</p>}
    {status&&<p role={retry||status==='visitOptIn'?'alert':'status'}>{t(status)}</p>}
    {expiry&&<p>{t('preferenceExpiry',{date:new Intl.DateTimeFormat(i18n.language,{dateStyle:'medium'}).format(expiry*1000)})}</p>}
    {retry&&retry!=='loadDisplay'&&<button onClick={()=>void submit(retry)}>{t('retry')}</button>}
  </fieldset>
}
