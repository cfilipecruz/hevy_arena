import { Experience } from './Experience'
import {AccountAccess} from './AccountAccess'
import {accountPortrait,type AccountControls} from './account'
import { portrait } from './portrait'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

const base = '/api/auth/hevy/'
type Session = { generation?:string; revision?:number; vault?:boolean; connectedAt?:number; portrait?: number[] | null; connected: boolean; total: number; page: number; reconcile_due: number; expires: number }

export function Connection({ returning, landing }: { returning: boolean, landing: React.ReactNode }) {
  const { t, i18n } = useTranslation()
  const [session, setSession] = useState<Session>()
  const [checked,stamp]=useState(0)
  const today=new Date().toDateString()
  const snapshot=useMemo(()=>session?.portrait?portrait(session.portrait):undefined,[session?.portrait,today])
  const historyThrough=useMemo(()=>{
    if(!session?.connectedAt||!session.portrait)return undefined
    const cutoff=session.connectedAt*1000
    const prior=session.portrait.reduce((latest,time)=>time<cutoff?Math.max(time,latest):latest,0)
    if(!prior)return -1
    const local=new Date(prior)
    return Date.UTC(local.getFullYear(),local.getMonth(),local.getDate())/86400000
  },[session?.portrait,session?.connectedAt])
  const [problem, setProblem] = useState(false)
  const [erased, setErased] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (erased || deleting) return
    const controller = new AbortController()
    const { signal } = controller
    let timer: number
    async function update() {
      try {
        const response = await fetch(base + 'session', { signal, headers: { 'X-Arena-Portrait': '1' } })
        if (!response.ok) throw new Error()
        const info: Session = await response.json()
        if (signal.aborted) return
        stamp(Date.now())
        setSession(previous=>{
          if (!previous?.portrait || !info.portrait || previous.expires!==info.expires) return info
          const same=previous.portrait.length===info.portrait.length &&
            previous.portrait.every((time,i)=>time===info.portrait?.[i])
          return same ? {...info,portrait:previous.portrait} : info
        })
        if (!info.connected) return
        if (!info.page && !info.reconcile_due) {
          timer = window.setTimeout(update, 60000)
          return
        }
        const sync = await fetch(base + 'sync', { method: 'POST', signal })
        if (!sync.ok || (await sync.json()).status === 'retry') throw new Error()
        if (!signal.aborted) timer = window.setTimeout(update, 1500)
      } catch {
        if (!signal.aborted) setProblem(true)
      }
    }
    void update()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [attempt, deleting, erased])

  async function signOut(){
    setDeleting(true)
    try{
      const response=await fetch(base+'logout',{method:'POST'})
      if(!response.ok)throw new Error()
      location.replace('/')
    }catch{setProblem(true);setDeleting(false)}
  }
  async function disconnect() {
    if (!window.confirm(t('confirmDelete'))) return
    setDeleting(true)
    try {
      const result = await fetch(base + 'disconnect', { method: 'POST' })
      if (result.status !== 204) throw new Error()
      setErased(true)
    } catch { setProblem(true) }
    finally { setDeleting(false) }
  }

  useEffect(() => {
    if (!session?.connected) return
    const expiration = window.setTimeout(()=>setSession({ ...session, portrait:null, connected:false }), Math.min(2147483647, Math.max(0, session.expires*1000-Date.now())))
    return ()=>clearTimeout(expiration)
  }, [session])
  if (erased) return <p role="status">{t('deleted')} {t('revoke')}</p>
  if (!returning && !session && !problem) return <p role="status">{t('sessionLoading')}</p>
  if (!returning && !session?.connected && !problem) return <>{landing}</>
  const active=session?.connected&&!session.page&&!session.reconcile_due&&!problem&&!deleting
  function experience(account?:AccountControls){
    if(!session?.portrait||!snapshot)return null
    const result=account?accountPortrait(session.portrait,account.view.zone,checked):snapshot
    return <Experience account={account} connection={{checked,total:session.total}} historyThrough={historyThrough}
      vault={session.vault} key={session.generation??session.expires} expiry={session.expires} result={result}/>
  }
  return <>
    {active &&
      (snapshot ? session.generation&&session.revision!==undefined?
        <AccountAccess key={session.generation+':'+session.revision} identity={{generation:session.generation,revision:session.revision}}>
          {experience}
        </AccountAccess>:experience() :
        <p>{t('pending')}</p>)}
    <section id="account" tabIndex={-1}>
    <details key={active&&snapshot?'compact':'full'} open={!active||!snapshot}>
    <summary>{t('sessionPrivacy')}</summary>
    <a href={i18n.language.startsWith('pt')?'/privacy/pt-PT':'/privacy'}>{t('privacyNotice')}</a>
    {returning && !session && !problem && <p>{t('sessionLoading')}</p>}
    {session?.connected && <>
      <h2>{t('connected')}</h2>
      <button disabled={deleting} onClick={signOut}>{t('accountLogout')}</button>
      <p>{t('accountPrivacy')}</p>
      <p role="status">{t(session.page || session.reconcile_due ? 'syncing' : 'complete')} {new Intl.NumberFormat(i18n.language).format(session.total)}</p>
      <p>{t('checked')} · {new Date(checked).toLocaleTimeString(i18n.language)}</p>
      <p>{t('expiry')} {new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(session.expires * 1000)}</p>
    </>}
    {problem && <>
      <p role="alert">{t('syncProblem')}</p>
      <button onClick={() => { setProblem(false); setAttempt(n => n + 1) }}>{t('retry')}</button>
    </>}
    {session && !session.connected && <p>{t('revoke')}</p>}
    {(session?.connected || problem) && <button className="danger" disabled={deleting} onClick={disconnect}>{t('disconnect')}</button>}
    </details>
    </section>
  </>
}
