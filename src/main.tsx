import { Connection } from './Connection'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import i18n from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import en from './locales/en.json'
import pt from './locales/pt-PT.json'
import './night.css'
import { Mark, Medal } from './Medal'
import { Experience } from './Experience'

const fragment = location.hash.slice(1)
const diagnostic = /^failed-(code|internal|(?:token|workouts)-(?:[1-5]\d\d|format|network|client|grant))$/.exec(fragment)?.[1]
if (fragment) history.replaceState(null, '', location.pathname)
const ticket = /^test=[a-f0-9]{64}$/.test(fragment) ? fragment.slice(5) : ''
const key = 'arena.language'
let initial = 'en'
try {
  if (localStorage.getItem(key) === 'pt-PT') initial = 'pt-PT'
} catch { /* Storage is optional. */ }

i18n.on('languageChanged', language => {
  document.documentElement.lang = language
})
await i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, 'pt-PT': { translation: pt } },
  lng: initial,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

const demo = !fragment && new URLSearchParams(location.search).has('demo')
function Status() {
  const { t, i18n } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function connect() {
    setBusy(true)
    try {
      const response = await fetch('/api/auth/hevy/start', {
        method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: ticket,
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
          {!fragment && <a className="action" href="?demo">{t('preview')} →</a>}
        </div>
        <div className="art"><Medal motif="dawn" legend={t('dawn')}/></div>
      </div>
  return (
    <>
    <header><Mark/>
      <label>
        <span>{t('language')}</span>
        <select value={i18n.language} onChange={event => {
          const language = event.currentTarget.value
          void i18n.changeLanguage(language)
          try { localStorage.setItem(key, language) } catch { /* Session only. */ }
        }}>
          <option value="en" lang="en">EN</option>
          <option value="pt-PT" lang="pt-PT">PT-PT</option>
        </select>
      </label>
    </header>
    <main>
      {demo ? <Experience/> : <>
      {ticket || location.protocol === 'file:' ? landing :
        <Connection returning={fragment === 'connected'} landing={landing}/>}
      {ticket && !failed && <section>
        <h2>{t('test')}</h2>
        <p>{t('privacy')}</p>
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
    <footer>{demo ? <><span>{t('sampleNote')}</span><a href="?">{t('exit')}</a></> : t('status')}</footer>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Status />)
