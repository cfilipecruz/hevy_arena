import {isLanguage,type Language} from './locale'
import {useOwnerHeaders} from './ownerSession'
import {ownerChanged,useOwnerChanges} from './profileChanges'
import {useRetention} from './useRetention'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

type Choice = {language:Language; guidance:boolean; until:number}
type Options = { guided:boolean; preference:(value:boolean)=>void }

async function request(ownerHeaders:Record<string,string>,action:'read'|'forget'|'save', signal:AbortSignal, choice?: Pick<Choice,'language'|'guidance'>) {
  const response = await fetch('/api/auth/hevy/profile', {
    method:'POST', headers:{...ownerHeaders,'Content-Type':'application/json'}, signal,
    body:JSON.stringify(choice ? {action,consent:true,...choice} : {action}),
  })
  if(action!=='read'){
    if(response.status!==204)throw new Error('profile')
    return null
  }
  if(response.status!==200)throw new Error('profile')
  const result=await response.json()
  if(result===null)return null
  if(!isLanguage(result.language)||typeof result.guidance!=='boolean'||
    !Number.isSafeInteger(result.until)||result.until*1000<=Date.now()||!Number.isFinite(new Date(result.until*1000).getTime())){
    throw new Error('profile')
  }
  return result as Choice
}

export function PrivatePreferences({guided,preference}:Options) {
  const {t,i18n}=useTranslation()
  const ownerHeaders=useOwnerHeaders()
  const [stored,setStored]=useState<Choice|null>()
  const [operation,setOperation]=useState<'read'|'save'|'forget'>('read')
  const [status,setStatus]=useState<'loading'|'ready'|'savedPrefs'|'removedPrefs'|'failed'|'appliedPrefs'>('loading')
  const [applying,apply]=useState(false)
  const [attempt,setAttempt]=useState(0)
  const language=isLanguage(i18n.language)?i18n.language:'en'
  useEffect(()=>{
    const controller=new AbortController()
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])
    async function run(){
      try{
        if(operation==='save') await request(ownerHeaders,'save',signal,{language,guidance:guided})
        if(operation==='forget') await request(ownerHeaders,'forget',signal)
        if(operation!=='read')ownerChanged()
        const value=await request(ownerHeaders,'read',signal)
        if(controller.signal.aborted)return
        if(signal.aborted||operation==='forget'&&value!==null||operation==='save'&&
          (value?.language!==language||value.guidance!==guided))throw new Error()
        setStored(value)
        setStatus(operation==='read'?'ready':operation==='save'?'savedPrefs':'removedPrefs')
      }catch{if(!controller.signal.aborted)setStatus('failed')}
    }
    void run()
    return ()=>controller.abort()
  },[operation,attempt])

  useOwnerChanges(()=>{
    setStored(null)
    setStatus('loading')
    setOperation('read')
    setAttempt(n=>n+1)
  })
  useRetention(stored?.until,()=>{
    setStored(null)
    if(status!=='failed'&&status!=='loading')setStatus('ready')
  })
  function start(next:typeof operation){
    if(status==='loading'||applying)return
    setStatus('loading')
    setOperation(next)
    setAttempt(n=>n+1)
  }
  return <div>
    <p>{t('preferenceNotice')}</p>
    {status==='loading'&&<p role="status">{t(operation==='read'?'sessionLoading':operation==='save'?'visitSaving':'visitRemoving')}</p>}
    {status==='failed'?<><p role="alert">{t('syncProblem')}</p>
      <button onClick={()=>start('read')}>{t('retry')}</button></>:
      <fieldset disabled={status==='loading'||applying}>
        <p role="status">{status!=='ready'&&status!=='loading'&&t(status)} {stored?t('preferenceExpiry',{
          date:new Intl.DateTimeFormat(i18n.language,{dateStyle:'medium'}).format(stored.until*1000)
        }):stored===null?t('emptyPrefs'):null}</p>
        <button className="link" onClick={()=>start('save')}>{t('savePrefs')}</button>
        {stored&&<>
          <button className="link" onClick={async()=>{
            if(stored.until*1000<=Date.now()){setStored(null);setStatus('ready');return}
            apply(true)
            try{
              const fresh=await request(ownerHeaders,'read',AbortSignal.timeout(15000))
              if(!fresh){setStored(null);setStatus('ready');return}
              if(fresh.language!==stored.language||fresh.guidance!==stored.guidance||fresh.until!==stored.until){
                setStored(fresh)
                setStatus('ready')
                return
              }
              await i18n.changeLanguage(fresh.language)
              preference(stored.guidance)
              setStatus('appliedPrefs')
            }catch{setStatus('failed')}
            finally{apply(false)}
          }}>{t('applyPrefs')}</button>
          <button className="link" onClick={()=>start('forget')}>{t('removePrefs')}</button>
        </>}
      </fieldset>}
  </div>
}
