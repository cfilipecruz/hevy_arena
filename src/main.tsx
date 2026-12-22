import { createRoot } from 'react-dom/client'
import i18n from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import en from './locales/en.json'
import pt from './locales/pt-PT.json'
import styles from './Status.module.css'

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

function Status() {
  const { t, i18n } = useTranslation()
  return (
    <main className={styles.page}>
      <strong>Hevy Arena</strong>
      <h1>{t('tagline')}</h1>
      <p>{t('status')}</p>
      <label>
        {t('language')}
        <select value={i18n.language} onChange={event => {
          const language = event.currentTarget.value
          void i18n.changeLanguage(language)
          try { localStorage.setItem(key, language) } catch { /* Session only. */ }
        }}>
          <option value="en" lang="en">English</option>
          <option value="pt-PT" lang="pt-PT">Português (Portugal)</option>
        </select>
      </label>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Status />)
