import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {formatted,stamp,type Journal} from './journal'
import './events.css'

const themes=['ticket','mirrorWeek','pause','wild'] as const
const icons={
  ticket:'M4 13H60V25Q48 32 60 39V51H4V39Q16 32 4 25ZM29 18V25H35V18ZM29 29V36H35V29ZM29 40V47H35V40Z',
  mirrorWeek:'M4 21L23 4V14H45Q61 14 60 35L49 29Q49 24 42 24H23V35ZM60 44L41 60V50H19Q3 50 4 29L15 35Q15 40 22 40H41V29Z',
  pause:'M10 8H26V56H10ZM38 8H54V56H38Z',
  wild:'M32 1L39 21 59 12 47 32 62 44 41 43 37 63 26 47 5 54 15 34 1 19 23 22Z'
}
export function eventFor(book:Journal,start:number) {
  const prior=new Set([1,2,3,4].flatMap(n=>book.history.get(start-7*n)?.days.map(day=>day-start+7*n)??[]))
  const days=book.history.get(start)?.days??[]
  const slot=Math.floor((start+3)/7)
  const kind=themes[((slot%4)+4)%4]!
  const key=(!prior.size || (kind==='wild'&&prior.size===7))?'ticket':kind
  const hits=days.find(day=>key==='ticket'||(key==='pause'?day-days[0]!>=2:
    key==='mirrorWeek'?prior.has(day-start):!prior.has(day-start)))
  return {key,start,hits,prior:[...prior].sort(),days}
}
type Edition=ReturnType<typeof eventFor>

export function Sticker({event}:{event:Edition}){
  const {t}=useTranslation()
  return <span className={'sticker '+event.key}><svg viewBox="0 0 64 64" aria-hidden="true">
    <path d={icons[event.key]} fill="currentColor" fillRule="evenodd"/></svg>{t(event.key+'Title')}</span>
}

export function Events({book}:{book:Journal}){
  const {t,i18n}=useTranslation()
  const [offset,set]=useState(0)
  const [archive,choose]=useState<number>()
  const past=[...book.history.keys()].reverse().filter(day=>day<book.current)
  const start=offset<0?(archive??past[0]):book.current+offset
  const date=(day:number)=>formatted(day,i18n.language)
  const event=start===undefined?undefined:eventFor(book,start)
  const slots=[0,1,2,3,4,5,6].filter(n=>event?.key==='mirrorWeek'?event.prior.includes(n):event?.key==='wild'?!event.prior.includes(n):true)
  return <>
    <div className="pills">{[0,7,-1].map(n=><button key={n} aria-pressed={offset===n} onClick={()=>set(n)}>{t(n===0?'nowWeek':n===7?'ahead':'past')}</button>)}</div>
    {offset<0&&past.length>0&&<label>{t('past')}<select value={start} onChange={e=>choose(Number(e.target.value))}>
      {past.map(day=><option key={day} value={day}>{date(day)}</option>)}</select></label>}
    {!event?<p>{t('noPast')}</p>:<article className="edition" key={start}>
      <div><small>{date(event.start)} – {date(event.start+6)}</small>
        <h2>{t(event.key+'Event')}</h2><p>{t(event.key+'Rule')}</p>
        {slots.length<7&&<p>{slots.map(n=>stamp(event.start+n).toLocaleDateString(i18n.language,{weekday:'short',timeZone:'UTC'})).join(' · ')}</p>}
        <b>{event.hits!==undefined?t('done')+' · '+date(event.hits):offset>0?t('futureNote'):offset<0?t('ended'):t('ongoing')}</b>
        <p>{t('soloRule')}</p></div>
      <div className={event.hits===undefined?'ghost':'stamped'}><Sticker event={event}/><small>{t(event.hits===undefined?'locked':'unlocked')}</small></div>
    </article>}
  </>
}

export function Seasons({book}:{book:Journal}){
  const {t}=useTranslation()
  const seasons=new Map<string,Set<string>>()
  for(const start of book.history.keys()){
    const date=stamp(start)
    const key=date.getUTCFullYear()+' · '+t('seasonLabel')+' '+(1+Math.floor(date.getUTCMonth()/3))
    const types=seasons.get(key)??new Set<string>()
    const event=eventFor(book,start)
    if(event.hits!==undefined) types.add(event.key)
    seasons.set(key,types)
  }
  return <section><p>{t('seasonRule')}</p>
    {!seasons.size && <p>{t('noArchive')}</p>}
    {[...seasons].reverse().map(([id,types])=><div className="audit" key={id}>
      <div><small>{id} · {types.size}/4</small><h2>{t(types.size>=3?'tourTitle':'seasonGoal')}</h2>
        <p>{[...types].map(key=>t(key+'Title')).join(' · ')}</p></div>
      {types.size>=3 && <span className="sticker wild">★ {id}</span>}
    </div>)}
  </section>
}
