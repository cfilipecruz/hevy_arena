import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {eventFor,formatted,type Journal} from './journal'
import {SeasonTour} from './Events'
import {Medal} from './Medal'
import {divisions,exhibition,seasons} from './seasons'
import './circuit.css'

function Exhibition(){
  const {t}=useTranslation()
  const [friends,set]=useState(true)
  const [joined,join]=useState(false)
  const {rows,team}=exhibition(friends,joined)
  return <details className="exhibition">
    <summary>{t('exampleLeague')}</summary>
    <p>{t('fiction')}</p>
    <div className="pills">{[true,false].map(flag=><button key={String(flag)} aria-pressed={friends===flag}
      onClick={()=>set(flag)}>{t(flag?'friendBoard':'openBoard')}</button>)}</div>
    <ol>{rows.map(row=><li key={row.name}><b>{row.name}</b> · {t(row.division)} <strong>{row.points}</strong></li>)}</ol>
    <h3>{t('relayDemo')}</h3>
    <p>{t('relayTask')} · {team}/11 {team===11?'✓':''}</p>
    <button onClick={()=>join(!joined)}>{t(joined?'resetRelay':'tryRelay')}</button>
  </details>
}
export function Circuit({book,events}:{book:Journal,events:()=>void}){
  const {t,i18n}=useTranslation()
  const date=(day:number)=>formatted(day,i18n.language)
  const {now,past,placed,editions}=seasons(book)
  const [ink,choose]=useState(()=>{
    try{return localStorage.getItem('arena.seasonInk')??''}catch{return ''}
  })
  const selected=editions.find(row=>row.theme===ink)
  const event=eventFor(book,book.current)
  const bonus=event.hits!==undefined
  const won=now.weeks>=8
  return <div className={'circuit '+(selected?.theme??now.theme)}>
    <article className="seasonArt">
      <div>
        <small>{date(now.start)} – {date(now.end)}</small>
        <h2>{t(now.theme)}</h2>
        <b>{t(now.inactive?'parked':!now.weeks?'unplaced':'division')} · {t(placed?'castIron':now.division)}</b>
        {placed&&<p>{t('earlyIron')}</p>}
        <progress value={Math.min(now.points,divisions.at(-1)![1])} max={divisions.at(-1)![1]} aria-label={t('seasonPoints')}/>
        <div className="track">{divisions.map(([k,n])=><span key={k}>{now.points>=n?'✓ ':''}{n}</span>)}</div>
        <p><b>{now.points} {t('seasonPoints')}</b> · {now.next?t('nextDivision',{points:now.next[1]-now.points,name:t(now.next[0])}):t('peak')}</p>
        {now.inactive&&<p>{t('resumeDivision')}</p>}
      </div>
      <div className="seasonPrize"><Medal motif={now.motif} tier={won?3:Math.min(2,now.index)}/>
        <b>{won?'✓ ':''}{t('souvenir')} · {Math.min(8,now.weeks)}/8</b></div>
    </article>
    {editions.length>0&&<label>{t('seasonInk')}
      <select value={selected?.theme??''} onChange={event=>{
        const value=event.target.value
        choose(value)
        try{localStorage.setItem('arena.seasonInk',value)}catch{/* Session only */}
      }}>
        <option value="">{t('seasonAuto')}</option>
        {[...new Set(editions.map(row=>row.theme))].map(theme=><option key={theme} value={theme}>{t(theme)}</option>)}
      </select>
    </label>}
    <div className="seasonPair">
      <section><small>{t('weekly')}</small><h2>{t(event.key+'Event')}</h2>
        <p>{t(event.key+'Rule')}</p>
        <b>{bonus?'✓ ':''}{t(bonus?'done':'seasonGoal')}</b>
        <button onClick={events}>{t(bonus?'reviewEvent':'openEvent')} →</button>
      </section>
      <section><small>{t('seasonPath')}</small><h2>{now.weeks} {t('active')}</h2>
        <p>{t('seasonSum',{weeks:now.weeks,pairs:now.pairs})}</p>
        <details><summary>{t('proof')}</summary><p>{t('circuitRule')}</p>
          {divisions.map(([name,goal])=><div key={name} className="audit">{t(name)}<b>{goal}</b></div>)}
        </details>
      </section>
    </div>
    <SeasonTour book={book}/>
    <details><summary>{t('pastSeasons')} · {past.length}</summary>
      {!past.length&&<p>{t('seasonEnds',{date:date(now.end)})}</p>}
      {past.map(row=><div className="former" key={row.id}><Medal motif={row.motif} tier={3} locked={row.weeks<8}/>
        <div><small>{date(row.start)} – {date(row.end)}</small><h3>{t(row.theme)} · {t(row.division)}</h3>
          <p>{row.points} {t('seasonPoints')} · {row.weeks} {t('active')}{row.weeks>=8?' · ✓ '+t('souvenir'):''}</p></div></div>)}
    </details>
    <Exhibition/>
  </div>
}
