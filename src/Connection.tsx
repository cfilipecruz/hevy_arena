import { Experience } from './Experience'
import { portrait } from './portrait'
import { localCalendar, trainingClock } from './trainingCalendar'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

const base = '/api/auth/hevy/'
type Session = { welcome?:import("../worker/welcome").WelcomeView; zone?:string; wait_seconds?:number; preferences?:boolean; medals?:import('./earnedMedals').Evidence; vault?:boolean; connectedAt?:number; portrait?: number[] | null; connected: boolean; total: number; page: number; reconcile_due: number; expires: number }

export function Connection({ returning, landing }: { returning: boolean, landing: React.ReactNode }) {
  const { t, i18n } = useTranslation()
  const [session, setSession] = useState<Session>()
  const [checked,stamp]=useState(0)
  const zone=session?.zone
  const today=zone?trainingClock(zone)(Date.now()).day:new Date().toDateString()
  const snapshot=useMemo(()=>{
    if(!session?.portrait)return undefined
    const data=zone?localCalendar(session.portrait,zone,Date.now()).data:portrait(session.portrait)
    return {...data,medals:session.medals}
  },[session?.portrait,session?.medals,today,zone])
  const historyThrough=useMemo(()=>{
    if(!session?.connectedAt||!session.portrait)return undefined
    const cutoff=session.connectedAt*1000
    const prior=session.portrait.reduce((latest,time)=>time<cutoff?Math.max(time,latest):latest,0)
    if(!prior)return -1
    if(zone)return Date.parse(trainingClock(zone)(prior).day+'T00:00:00Z')/86400000
    const local=new Date(prior)
    return Date.UTC(local.getFullYear(),local.getMonth(),local.getDate())/86400000
  },[session?.portrait,session?.connectedAt,zone])
  const [problem, setProblem] = useState(false)
  const [deleteProblem, setDeleteProblem] = useState(false)
  const [erased, setErased] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (erased || deleting || deleteProblem) return
    const controller = new AbortController()
    const { signal } = controller
    let timer: number
    async function update() {
      try {
        const response = await fetch(base + 'session', { signal, headers: { 'X-Arena-Portrait': '1', 'X-Arena-Zone':Intl.DateTimeFormat().resolvedOptions().timeZone } })
        if (!response.ok) throw new Error()
        const info: Session = await response.json()
        if (signal.aborted) return
        setProblem(false)
        stamp(Date.now())
        setSession(previous=>{
          if (!previous?.portrait || !info.portrait || previous.expires!==info.expires) return info
          const same=previous.portrait.length===info.portrait.length &&
            previous.portrait.every((time,i)=>time===info.portrait?.[i])
          return same ? {...info,portrait:previous.portrait} : info
        })
        if (!info.connected || info.expires*1000<=Date.now()) return
        if (!info.page && !info.reconcile_due) {
          timer = window.setTimeout(update, 60000)
          return
        }
        if (info.wait_seconds && info.wait_seconds>0) {
          timer = window.setTimeout(update, Math.min(60000,info.wait_seconds*1000+250))
          return
        }
        const sync = await fetch(base + 'sync', { method: 'POST', signal })
        if (!sync.ok || (await sync.json()).status === 'retry') throw new Error()
        if (!signal.aborted) timer = window.setTimeout(update, 1500)
      } catch {
        if (!signal.aborted) {
          setProblem(true)
          timer = window.setTimeout(update, 30000)
        }
      }
    }
    void update()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [attempt, deleting, erased, deleteProblem])

  async function logout(){
    setDeleteProblem(false)
    setDeleting(true)
    try{
      const response=await fetch(base+'logout',{method:'POST'})
      if(response.status!==204)throw new Error()
      location.replace('/')
    }catch{setProblem(true);setDeleting(false)}
  }

  async function disconnect() {
    if (!window.confirm(t('confirmDelete'))) return
    setDeleteProblem(false)
    setDeleting(true)
    try {
      const result = await fetch(base + 'disconnect', { method: 'POST' })
      if (result.status !== 204) throw new Error()
      setErased(true)
    } catch { setDeleteProblem(true) }
    finally { setDeleting(false) }
  }

  useEffect(() => {
    if (!session?.connected) return
    const expiration = window.setTimeout(()=>setSession(previous=>previous===session?{...session,portrait:null,medals:undefined,connected:false}:previous), Math.min(2147483647, Math.max(0, session.expires*1000-Date.now())))
    return ()=>clearTimeout(expiration)
  }, [session])
  if (erased) return <p role="status">{t('deleted')} {t('revoke')}</p>
  if (!returning && !session && !problem) return <p role="status">{t('sessionLoading')}</p>
  if (!returning && !session?.connected && !problem) return <>{landing}</>
  const active=session?.connected&&session.expires*1000>Date.now()&&!session.page&&!session.reconcile_due&&!problem&&!deleting&&!deleteProblem
  return <>
    {active &&
      (snapshot ? <Experience connection={{visit:session.welcome?{view:session.welcome,refresh:()=>setAttempt(n=>n+1)}:undefined,checked,total:session.total,preferences:session.preferences,zone}} historyThrough={historyThrough} vault={session.vault} key={session.expires} expiry={session.expires} result={snapshot}/> :
        <p>{t('pending')}</p>)}
    <section id="account" tabIndex={-1}>
    <details key={active&&snapshot?'compact':'full'} open={!active||!snapshot}>
    <summary>{t('sessionPrivacy')}</summary>
    {session?.welcome&&<p>{t('visitNotice')}</p>}
    {returning && !session && !problem && <p>{t('sessionLoading')}</p>}
    {session?.connected && <>
      <h2>{t('connected')}</h2>
      {!problem&&!deleteProblem&&<p role="status">{t(session.page || session.reconcile_due ? 'syncing' : 'complete')} {new Intl.NumberFormat(i18n.language).format(session.total)}</p>}
      {!problem&&!deleteProblem&&!!session.wait_seconds&&!!(session.page||session.reconcile_due)&&
        <p>{t('syncWait',{time:new Date(checked+session.wait_seconds*1000).toLocaleTimeString(i18n.language)})}</p>}
      <p>{t('checked')} · {new Date(checked).toLocaleTimeString(i18n.language)}</p>
      <p>{t('expiry')} {new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(session.expires * 1000)}</p>
    </>}
    {deleteProblem&&<p role="alert">{t('eraseProblem')}</p>}
    {problem && !deleteProblem && <>
      <p role="alert">{t('syncProblem')}</p>
      <button onClick={() => { setProblem(false); setAttempt(n => n + 1) }}>{t('retry')}</button>
    </>}
    {session && !session.connected && <p>{t('revoke')}</p>}
    {session?.connected&&session.welcome&&<button disabled={deleting} onClick={logout}>{t('visitLogout')}</button>}
    {(session?.connected || problem || deleteProblem) && <button className="danger" disabled={deleting} onClick={disconnect}>{t('disconnect')}</button>}
    </details>
    </section>
  </>
}
