import { Friends } from './Friends'
import './night.css'
import { preferences } from './Profile'
import { HevyEntry } from './HevyEntry'
import { Connection } from './Connection'
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import i18n from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import {Languages,resources} from './languages'
import { Mark, Medal } from './Medal'
import { portrait } from './portrait'
import { Demo, Experience } from './Experience'
import { InspectReceipt } from './InspectReceipt'

import './system.css'
import './home.css'
import './player.css'
import './identity.css'
import './composition.css'
import './journeyPlay.css'
import './entry.css'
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
  const saved=localStorage.getItem(key)
  if(saved&&Object.hasOwn(resources,saved))initial=saved
} catch { /* Storage is optional. */ }

i18n.on('languageChanged', language => {
  document.documentElement.lang = language
  try { localStorage.setItem(key,language) } catch { /* Device storage is optional. */ }
})
await i18n.use(initReactI18next).init({
  resources,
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
  const search = new URLSearchParams(location.search)
  const privacy = search.has('privacy')
  const entry = ticket || search.has('connect')
  const landing = entry || privacy ? <HevyEntry invitation={ticket} privacy={privacy}/> : <div className="landing entryHero">
    <div>
      <small>{t('entryLabel')}</small>
      <h1>{t('tagline')}</h1>
      <p>{t('entryPlay')}</p>
      {location.protocol!=='file:'&&<><a className="action" href="?connect">{t('entryLink')} →</a>
        <p className="entryHint">{t('entryLimit')}</p></>}
      <div className="entryLinks">
        <a href="?demo">{t('entrySample')}</a>
        <a href="?circle">{t('friends')}</a>
        {location.protocol!=='file:'&&<a href="?privacy">{t('privacyLabel')}</a>}
      </div>
    </div>
    <div className="art cast" aria-hidden="true"><Medal motif="bag"/><Medal motif="rise" tier={0}/><Medal motif="daylight"/></div>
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
          <Languages short/>
        </select>
      </label>
    </header>
    <main>
      {import.meta.env.MODE === 'private-review' ? <PrivateReview/> : inspection ? <InspectReceipt initial={fragment.slice(8)}/> : circle ? <><a href="?">← {t('backArena')}</a><Friends initial={fragment.startsWith('friend=')?fragment.slice(7,657):''}/></> : demo ? <Demo/> : <>
      {fragment === 'capacity' && <p role="alert">{t('entryFull')}</p>}
      {fragment === 'declined' && <h2>{t('declined')}</h2>}
      {diagnostic && <p role="alert">
        {t(diagnostic.startsWith('token-') ? 'tokenError' : diagnostic.startsWith('workouts-') ? 'workoutError' : 'failed')}
        {' '}<code>{diagnostic}</code>
      </p>}
      {fragment === 'failed' && <p role="alert">{t('failed')}</p>}
      {(diagnostic || fragment === 'failed') && <p>{t('revoke')}</p>}
      {privacy || location.protocol === 'file:' ? landing :
        <Connection returning={fragment === 'connected'} landing={landing}/>}
      </>}
    </main>
    {import.meta.env.MODE !== 'private-review' && !inspection && !circle && demo && <footer><span>{t('sampleNote')}</span><a href="?">{t('exit')}</a></footer>}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Status />)
