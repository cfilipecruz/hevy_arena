import {OwnerSession,continuityHeader} from './ownerSession'
import { Experience } from './Experience'
import { portrait } from './portrait'
import { localCalendar, trainingClock } from './trainingCalendar'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

const base = '/api/auth/hevy/'
type Session = { pilot?:boolean; stamp?:string; unresolved?:number; continuity?:string; welcome?:import("../worker/welcome").WelcomeView; zone?:string; wait_seconds?:number; preferences?:boolean; medals?:import('./earnedMedals').Evidence; vault?:boolean; connectedAt?:number; portrait?: number[] | null; connected: boolean; total: number; page: number; reconcile_due: number; expires: number }

function AccountLoading({label,announce=true}:{label:string,announce?:boolean}){
  return <section className="accountPending" role={announce?"status":undefined}>
    <p>{label}</p>
    <div aria-hidden="true"><i/><i/><i/><i/></div>
  </section>
}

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
  const [retrying,retry]=useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (erased || deleting || deleteProblem) return
    const controller = new AbortController()
    const { signal } = controller
    let timer: number
    let current=''
    async function update() {
      const request=AbortSignal.any([signal,AbortSignal.timeout(20000)])
      try {
        const response = await fetch(base + 'session', { signal:request, headers: { 'X-Arena-Current':current,'X-Arena-Portrait': '1', 'X-Arena-Zone':Intl.DateTimeFormat().resolvedOptions().timeZone } })
        if (response.status===401||response.status===403) {
          if(!signal.aborted)setSession(undefined)
          throw new Error()
        }
        if(response.status===204&&current&&!signal.aborted){
          setProblem(false)
          stamp(Date.now())
          timer=window.setTimeout(update,60000)
          return
        }
        if (!response.ok) throw new Error()
        const info: Session = await response.json()
        if (signal.aborted) return
        current=info.connected&&info.portrait&&info.stamp?info.stamp:''
        setProblem(false)
        stamp(Date.now())
        setSession(previous=>{
          if(!info.pilot&&info.connected&&info.continuity&&info.continuity===previous?.continuity&&previous.portrait&&
            !info.portrait&&(info.page||info.reconcile_due)&&info.expires===previous.expires){
            return {...info,portrait:previous.portrait,medals:previous.medals,zone:previous.zone,welcome:previous.welcome}
          }
          if (!previous?.portrait || !info.portrait || previous.expires!==info.expires || previous.continuity!==info.continuity) return info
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
        const sync = await fetch(base + 'sync', { method: 'POST',headers:continuityHeader(info.continuity), signal:request })
        if(sync.status===401||sync.status===403){
          if(!signal.aborted)setSession(undefined)
          throw new Error()
        }
        if (!sync.ok || (await sync.json()).status === 'retry') throw new Error()
        if (!signal.aborted) timer = window.setTimeout(update, 1500)
      } catch {
        if (!signal.aborted) {
          current=''
          setProblem(true)
          timer = window.setTimeout(update, 30000)
        }
      }finally{
        if(!signal.aborted)retry(false)
      }
    }
    void update()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [attempt, deleting, erased, deleteProblem])

  async function logout(){
    if(deleting)return
    setDeleteProblem(false)
    setDeleting(true)
    try{
      const response=await fetch(base+'logout',{method:'POST',headers:continuityHeader(session?.continuity),signal:AbortSignal.timeout(15000)})
      if(response.status!==204)throw new Error()
      location.replace('/')
    }catch{setProblem(true);setDeleting(false)}
  }

  async function disconnect() {
    if (deleting||!window.confirm(t('confirmDelete'))) return
    setDeleteProblem(false)
    setDeleting(true)
    try {
      const result = await fetch(base + 'disconnect', { method: 'POST',headers:continuityHeader(session?.continuity),signal:AbortSignal.timeout(15000) })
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
  if (erased) return <><p role="status">{t('deleted')} {t('revoke')}</p><a href="./">{t('backArena')}</a></>
  if (!session && !problem) return <AccountLoading label={t('sessionLoading')}/>
  if (!returning && !session?.connected && !problem) return <>{landing}</>
  const active=session?.connected&&session.expires*1000>Date.now()&&!deleting&&!deleteProblem
  const checking=!!(session?.page||session?.reconcile_due||session?.portrait===null&&!session.pilot)
  const incomplete=!!session?.unresolved&&!session.page&&!session.reconcile_due
  const refreshing=!!(session?.page||session?.reconcile_due||problem)
  return <>
    {active&&snapshot&&refreshing&&<p>{t('visitStale')}</p>}
    {active && !session.pilot &&
      (snapshot ? <div className="accountContent" inert={refreshing} aria-busy={refreshing}><OwnerSession.Provider value={session.continuity}><Experience connection={{visit:session.welcome?{view:session.welcome,refresh:()=>setAttempt(n=>n+1)}:undefined,checked,total:session.total,preferences:session.preferences,zone}} historyThrough={historyThrough} vault={session.vault} key={session.continuity??session.expires} expiry={session.expires} result={snapshot}/></OwnerSession.Provider></div> :
        incomplete?<section className="accountPending">
          <h2>{t('visitEvidence')}</h2>
          <p>{t('visitEvidenceHelp')}</p>
        </section>:<AccountLoading announce={false} label={t('pending')}/>)}
    <section id="account" tabIndex={-1}>
    <details key={active&&snapshot&&!refreshing?'compact':'full'} open={!active||!snapshot||refreshing}>
    <summary>{t('sessionPrivacy')}</summary>
    {session?.welcome&&<p>{t('visitNotice')}</p>}
    {session?.connected && <>
      <h2>{t('connected')}</h2>
      {session.pilot&&<p>{t('pilotScope')}</p>}
      {!problem&&!deleteProblem&&!deleting&&<p role="status">{incomplete?t('visitIncomplete',{count:session.unresolved}):<>
        {checking&&<progress className="syncPulse" aria-label={t('syncing')}/>}
        {session.page>0&&<span>{t('syncPage',{page:session.page.toLocaleString(i18n.language)})} · </span>}
        {t(checking?'syncing':'complete')} {new Intl.NumberFormat(i18n.language).format(session.total)}</>}</p>}
      {!problem&&!deleteProblem&&!deleting&&!!session.wait_seconds&&!!(session.page||session.reconcile_due)&&
        <p>{t('syncWait',{time:new Date(checked+session.wait_seconds*1000).toLocaleTimeString(i18n.language)})}</p>}
      <p>{t('checked')} · {new Date(checked).toLocaleTimeString(i18n.language)}</p>
      <p>{t('expiry')} {new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(session.expires * 1000)}</p>
    </>}
    {incomplete&&!problem&&!deleteProblem&&!deleting&&
      <button disabled={retrying} onClick={()=>{retry(true);setAttempt(n=>n+1)}}>{t(retrying?'sessionLoading':'visitRecheck')}</button>}
    {deleteProblem&&<p role="alert">{t('eraseProblem')}</p>}
    {problem && !deleteProblem && <>
      <p role="alert">{t('syncProblem')}</p>
      <button disabled={retrying} onClick={() => { retry(true);setAttempt(n=>n+1) }}>{t(retrying?'sessionLoading':'retry')}</button>
    </>}
    {session && !session.connected && <><p>{t('revoke')}</p><a href="?connect">{t('entryLink')}</a></>}
    {session?.connected&&session.welcome&&<button disabled={deleting} onClick={logout}>{t('visitLogout')}</button>}
    {deleting&&<p role="status">{t('visitSaving')}</p>}
    {(session?.connected || problem || deleteProblem) && <button className="danger" disabled={deleting} onClick={disconnect}>{t('disconnect')}</button>}
    </details>
    </section>
  </>
}
