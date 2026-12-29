import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

type Choice = {language:'en'|'pt-PT'; guidance:boolean; until:number}
type Options = { guided:boolean; preference:(value:boolean)=>void }

async function request(action:'read'|'forget'|'save', signal:AbortSignal, choice?: Pick<Choice,'language'|'guidance'>) {
  const response = await fetch('/api/auth/hevy/profile', {
    method:'POST', headers:{'Content-Type':'application/json'}, signal,
    body:JSON.stringify(choice ? {action,consent:true,...choice} : {action}),
  })
  if (!response.ok) throw new Error('profile')
  return response.status===204 ? null : await response.json() as Choice|null
}

export function PrivatePreferences({guided,preference}:Options) {
  const {t,i18n}=useTranslation()
  const [stored,setStored]=useState<Choice|null>()
  const [operation,setOperation]=useState<'read'|'save'|'forget'>('read')
  const [status,setStatus]=useState<'loading'|'ready'|'savedPrefs'|'removedPrefs'|'failed'|'appliedPrefs'>('loading')
  const [attempt,setAttempt]=useState(0)
  const language=i18n.language==='pt-PT'?'pt-PT':'en'
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    async function run(){
      try{
        if(operation==='save') await request('save',signal,{language,guidance:guided})
        if(operation==='forget') await request('forget',signal)
        const value=await request('read',signal)
        if(signal.aborted)return
        setStored(value)
        setStatus(operation==='read'?'ready':operation==='save'?'savedPrefs':'removedPrefs')
      }catch{if(!signal.aborted)setStatus('failed')}
    }
    void run()
    return ()=>controller.abort()
  },[operation,attempt])

  function start(next:typeof operation){
    setStatus('loading')
    setOperation(next)
    setAttempt(n=>n+1)
  }
  return <div>
    <p>{t('preferenceNotice')}</p>
    {status==='failed'?<><p role="alert">{t('syncProblem')}</p>
      <button onClick={()=>start('read')}>{t('retry')}</button></>:
      status==='loading'?<p role="status">{t('sessionLoading')}</p>:<>
        <p role="status">{status!=='ready'&&t(status)} {stored?t('preferenceExpiry',{
          date:new Intl.DateTimeFormat(i18n.language,{dateStyle:'medium'}).format(stored.until*1000)
        }):t('emptyPrefs')}</p>
        <button className="link" onClick={()=>start('save')}>{t('savePrefs')}</button>
        {stored&&<>
          <button className="link" onClick={async()=>{
            try{
              await i18n.changeLanguage(stored.language)
              preference(stored.guidance)
              setStatus('appliedPrefs')
            }catch{setStatus('failed')}
          }}>{t('applyPrefs')}</button>
          <button className="link" onClick={()=>start('forget')}>{t('removePrefs')}</button>
        </>}
      </>}
  </div>
}
