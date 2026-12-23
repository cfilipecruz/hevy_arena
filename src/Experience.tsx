import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Medal } from './Medal'

const medals = ['crown','sun','summit','bolt','star'] as const
const pages = ['home','collection','missions'] as const

// Fixed sample snapshots, deliberately independent of the private sync session.
export function Experience() {
  const { t, i18n } = useTranslation()
  const [page, setPage] = useState<typeof pages[number]>('home')
  const [profile, change] = useState<'dawn'|'night'>('dawn')
  const [selected, select] = useState<typeof medals[number]>('crown')
  const [seen, mark] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  function show(id: typeof selected) {
    select(id)
    if (id === 'crown') mark(true)
    dialog.current?.showModal()
  }
  return <>
    <nav>{pages.map(id=><button key={id} aria-current={page===id?'page':undefined}
      onClick={()=>setPage(id)}>{t(id)}</button>)}</nav>
    <div className="strip"><small>{t('example')} / {t('week')}</small>
      <button className="link" onClick={()=>{change(profile==='dawn'?'night':'dawn');mark(false)}}>{t('switchProfile')} ↻</button>
    </div>
    {page==='home' ? <>
      <section className="hero" aria-live="polite">
        <div className="art"><Medal key={profile} motif={profile} legend={t(profile)}/></div>
        <div className="copy"><small>{t('identity')}</small><h1>{t(profile)}</h1>
          <b>{t(profile+'Fact')}</b><p>{t(profile+'Joke')}</p>
          <details><summary>{t('proof')}</summary><p>{t('explain')}</p></details>
        </div>
      </section>
      <div className="panels">
        <section><small>{t('rank')}</small>
          <div className="strip"><b>{t('level')}</b><span>{(1500).toLocaleString(i18n.language)} XP</span></div>
          <progress aria-label={t('level')} value={150} max={400}/><p>{t('next')}</p>
        </section>
        <section className="reward"><small>{t('earned')}</small>
          <button onClick={()=>show('crown')}>{t(seen?'replay':'reveal')} →</button>
        </section>
      </div>
    </> : page==='collection' ? <section><h1>{t('medals')}</h1>
      <div className="shelf">{medals.map(id=><button key={id} onClick={()=>show(id)}>
        <Medal motif={id} legend={t(id)}/>{t(id)}</button>)}</div>
    </section> : <section><h1>{t('weekly')}</h1><p>{t('missionNote')}</p>
      <div className="panels">{['one','two','three'].map((id,i)=><section key={id}>
        <small>{t('days')} · {Math.min(2,i+1)} / {i+1}</small><h2>{t(id)}</h2>
        <progress aria-label={t(id)} value={Math.min(i+1,2)} max={i+1}/>
      </section>)}</div>
    </section>}
    <dialog ref={dialog} aria-labelledby="award">
      <small>ARENA / {t('example')}</small>
      <Medal motif={selected} legend={t(selected)}/>
      <h2 id="award">{t(selected)}</h2><p>{t(selected+'Info')}</p>
      <button onClick={()=>dialog.current?.close()}>{t('close')}</button>
    </dialog>
  </>
}
