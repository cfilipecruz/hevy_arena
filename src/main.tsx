import { Friends } from './Friends'
import './night.css'
import { preferences } from './Profile'
import { Connection } from './Connection'
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import i18n from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import en from './locales/en.json'
import pt from './locales/pt-PT.json'
import { Mark, Medal } from './Medal'
import { portrait } from './portrait'
import { Demo, Experience } from './Experience'
import { InspectReceipt } from './InspectReceipt'

import './system.css'
import './home.css'
import './player.css'
import './identity.css'
import './composition.css'
preferences()
const fragment = location.hash.slice(1)
const inspection = new URLSearchParams(location.search).has('verify')&&(!fragment||/^receipt=[a-f0-9]{64}$/.test(fragment))
const diagnostic = /^failed-(code|internal|(?:token|workouts)-(?:[1-5]\d\d|format|network|client|grant))$/.exec(fragment)?.[1]
const circle=new URLSearchParams(location.search).has('circle')
if (fragment) history.replaceState(null, '', location.pathname+(circle?'?circle':''))
const ticket = /^test=[a-f0-9]{64}$/.test(fragment) ? fragment.slice(5) : ''
const key = 'arena.language'
let initial = 'en'
try {
  if (localStorage.getItem(key) === 'pt-PT') initial = 'pt-PT'
} catch { /* Storage is optional. */ }

i18n.on('languageChanged', language => {
  document.documentElement.lang = language
  try { localStorage.setItem(key,language) } catch { /* Device storage is optional. */ }
})
await i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, 'pt-PT': { translation: pt } },
  lng: initial,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

const demo = !fragment && new URLSearchParams(location.search).has('demo')
// Compiled only for the one-shot loopback runner. Never an OAuth session.
function PrivateReview() {
  const { t } = useTranslation()
  const [snapshot, setSnapshot] = useState<ReturnType<typeof portrait> | null>()
  useEffect(()=>{
    const controller = new AbortController()
    const finish = () => { controller.abort(); setSnapshot(null) }
    const timer = window.setTimeout(finish, 86400000)
    window.addEventListener('pagehide', finish)
    void fetch('/snapshot', {method:'POST', headers:{'X-Review':fragment}, signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])})
      .then(async r=>{
        if (!r.ok) throw new Error()
        const times:number[] = await r.json()
        if (!controller.signal.aborted) setSnapshot(portrait(times))
      }).catch(finish)
    return ()=>{ controller.abort(); clearTimeout(timer); window.removeEventListener('pagehide',finish) }
  },[])
  if (!snapshot) return <p role="status">{snapshot===null?t('over'):t('waiting')}</p>
  return <><Experience result={snapshot}/>
    <footer><span>{t('localNote')}</span><button className="link" onClick={()=>setSnapshot(null)}>{t('finish')}</button></footer>
  </>
}

function Status() {
  const { t, i18n } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function connect() {
    if(busy)return
    setBusy(true)
    try {
      const response = await fetch('/api/auth/hevy/start', {
        method: 'POST', signal:AbortSignal.timeout(15000),headers: { 'Content-Type': 'text/plain' }, body: ticket,
      })
      if (!response.ok) throw new Error()
      const url = new URL((await response.json()).url)
      if (url.origin !== 'https://hevy.com' || url.pathname !== '/oauth/authorize') throw new Error()
      location.assign(url)
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }
  const landing = <div className="landing">
        <div><small>{t('identity')}</small>
          <h1>{t('tagline')}</h1>
          {!fragment && <><a className="action" href="?demo">{t('preview')} →</a> <a className="circleLink" href="?circle">{t('friends')} ↗</a></>}
        </div>
        <div className="art cast"><Medal motif="bag"/><Medal motif="rise" tier={0}/><Medal motif="daylight"/></div>
      </div>
  return (
    <>
    <header id="arenaHeader"><Mark/>
      <label>
        <span>{t('language')}</span>
        <select value={i18n.language} onChange={event => {
          const language = event.currentTarget.value
          void i18n.changeLanguage(language)
        }}>
          <option value="en" lang="en">EN</option>
          <option value="pt-PT" lang="pt-PT">PT-PT</option>
        </select>
      </label>
    </header>
    <main>
      {import.meta.env.MODE === 'private-review' ? <PrivateReview/> : inspection ? <InspectReceipt initial={fragment.slice(8)}/> : circle ? <><a href="?">← {t('backArena')}</a><Friends initial={fragment.startsWith('friend=')?fragment.slice(7,657):''}/></> : demo ? <Demo/> : <>
      {ticket || location.protocol === 'file:' ? landing :
        <Connection returning={fragment === 'connected'} landing={landing}/>}
      {ticket && !failed && <section>
        <h2>{t('test')}</h2>
        <p>{t('privacy')}</p>
        <p>{t('visitNotice')}</p>
        <button disabled={busy} onClick={connect}>{busy ? t('waiting') : t('connect')}</button>
      </section>}
      {fragment === 'declined' && <h2>{t('declined')}</h2>}
      {diagnostic && <p role="alert">
        {t(diagnostic.startsWith('token-') ? 'tokenError' : diagnostic.startsWith('workouts-') ? 'workoutError' : 'failed')}
        {' '}<code>{diagnostic}</code>
      </p>}
      {(fragment === 'failed' || failed) && <p role="alert">{t('failed')}</p>}
      {(diagnostic || fragment === 'failed') && <p>{t('revoke')}</p>}
      </>}
    </main>
    {import.meta.env.MODE !== 'private-review' && !inspection && !circle && demo && <footer><span>{t('sampleNote')}</span><a href="?">{t('exit')}</a></footer>}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Status />)
