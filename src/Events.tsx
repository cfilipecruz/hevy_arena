import {quarter,placement,seasonalRecords,divisions} from './divisions'
import {calendar} from './questPlan'
import {Medal} from './Medal'
import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {formatted,stamp,type Journal} from './journal'
import './events.css'

import {eventFor} from './journal'
export {eventFor}
const icons={
  ticket:'M4 13H60V25Q48 32 60 39V51H4V39Q16 32 4 25ZM29 18V25H35V18ZM29 29V36H35V29ZM29 40V47H35V40Z',
  mirrorWeek:'M4 21L23 4V14H45Q61 14 60 35L49 29Q49 24 42 24H23V35ZM60 44L41 60V50H19Q3 50 4 29L15 35Q15 40 22 40H41V29Z',
  pause:'M10 8H26V56H10ZM38 8H54V56H38Z',
  wild:'M32 1L39 21 59 12 47 32 62 44 41 43 37 63 26 47 5 54 15 34 1 19 23 22Z'
}
export const eventArt={ticket:'postcard',pause:'hammock',mirrorWeek:'bridge',wild:'festival'} as const
type Edition=ReturnType<typeof eventFor>

export function Sticker({event}:{event:Edition}){
  const {t}=useTranslation()
  return <span className={'sticker '+event.key}><svg viewBox="0 0 64 64" aria-hidden="true">
    <path d={icons[event.key]} fill="currentColor" fillRule="evenodd"/></svg>{t(event.key+'Title')}</span>
}

export function Events({book,following,follow,recap}:{book:Journal,following?:number,follow:(n?:number)=>void,recap:(n:number)=>void}){
  const {t,i18n}=useTranslation()
  const week=calendar(book)
  const [offset,set]=useState(0)
  const [archive,choose]=useState<number>()
  const past=[...book.history.keys()].reverse().filter(day=>day<book.current)
  const start=offset<0?(archive??past[0]):book.current+offset
  const date=(day:number)=>formatted(day,i18n.language)
  const event=start===undefined?undefined:eventFor(book,start)
  const closed=offset===0&&event?.hits===undefined&&!week.canJoin
  const slots=[0,1,2,3,4,5,6].filter(n=>event?.key==='mirrorWeek'?event.prior.includes(n):event?.key==='wild'?!event.prior.includes(n):true)
  return <>
    <div className="pills eventDates">{[0,7,-1].map(n=><button key={n} aria-pressed={offset===n} onClick={()=>set(n)}>{t(n===0?'nowWeek':n===7?'ahead':'past')}</button>)}</div>
    {offset<0&&past.length>0&&<label>{t('past')}<select value={start} onChange={e=>choose(Number(e.target.value))}>
      {past.map(day=><option key={day} value={day}>{date(day)}</option>)}</select></label>}
    {!event?<button onClick={()=>set(0)}>{t('nowWeek')} →</button>:<article className="edition" key={start}>
      <div><small>{date(event.start)} – {date(event.start+6)}</small>
        <h2>{t(event.key+'Event')}</h2><p>{t(event.key+'Rule')}</p>
        {slots.length<7&&!closed&&<p>{slots.filter(n=>offset!==0||event.hits!==undefined||week.slots[n]?.open).map(n=>stamp(event.start+n).toLocaleDateString(i18n.language,{weekday:'short',timeZone:'UTC'})).join(' · ')}</p>}
        <b>{event.hits!==undefined?t('done')+' · '+date(event.hits):offset>0?t('futureNote'):closed?t('closedWindow'):offset<0?t('ended'):t('ongoing')}</b>
        {offset===0&&!closed&&event.hits===undefined&&<progress aria-label={t(event.key+'Event')} value={event.key==='pause'&&event.days.length?1:0} max={event.key==='pause'?2:1}/>}
        {event.hits!==undefined?<button onClick={()=>recap(event.start)}>{t('openRecap')} →</button>:closed?<button onClick={()=>set(7)}>{t('nextWindow')} →</button>:offset===0&&<>
          <button aria-pressed={following===start} onClick={()=>follow(following===start?undefined:event.start)}>{t(following===start?'leaveEvent':'joinEvent')}</button>
          {following===start&&<span role="status">✓ {t('trackingEvent')}</span>}
        </>}
        <details><summary>{t('proof')}</summary><p>{t('soloRule')}</p><p>{t('eventHelp')}</p></details></div>
      <div className={event.hits===undefined?'ghost':'stamped'}><Medal motif={eventArt[event.key]}/><Sticker event={event}/><small>{t(event.hits===undefined?'locked':'unlocked')}</small></div>
    </article>}
    <SeasonTour book={book}/>
  </>
}

type SeasonProgress={target?:number,wearing?:number,pin:(key:number|null)=>void,plan:(weeks:number)=>void,saving?:boolean}

function DivisionRecord({book,progress}:{book:Journal,progress?:SeasonProgress}){
  const {t,i18n}=useTranslation()
  const records=seasonalRecords(book).reverse()
  const [picked,select]=useState<number>()
  const season=records.find(entry=>entry.key===picked)??records[0]!
  const name=(key:number)=>t('seasonName',{season:key%4+1,year:Math.floor(key/4),tour:t('seasonLabel')})
  const position=placement(season,records)
  const worn=progress?.wearing===season.key
  const change=season.points===0?'divisionPause':season.next>season.tier?'divisionUp':
    season.next<season.tier?'divisionDown':'divisionHold'
  return <section className="tourPrize">
    <Medal motif="festival" tier={season.tier} locked={season.points<60}/>
    <div>
      <small>{t('divisionFree')}</small>
      <h2>{t('soloDivision')} · {t(divisions[season.tier]!)}</h2>
      <label>{t('seasonLabel')}
        <select value={season.key} onChange={event=>select(Number(event.target.value))}>
          {records.map(record=><option key={record.key} value={record.key}>{name(record.key)} · {record.points}</option>)}
        </select>
      </label>
      <div aria-live="polite">
        <b>{t('divisionPoints')} · {season.points}/80</b>
        <progress value={season.points} max={80} aria-label={t('soloDivision')}/>
        {season.returning&&<p>{t('divisionReturn')}</p>}
        <p>{t(season.closed?'divisionResult':'divisionForecast')} · {t(change)} · {t(divisions[season.next]!)}</p>
        <p>{t('seasonCup')} · {t(season.points>=60?'unlocked':'locked')}</p>
      </div>
      {season.points>0&&<p>{t('myPosition',{place:position.place,total:position.total})}
        {position.tied>1&&<> · {t('samePoints',{count:position.tied})}</>}</p>}
      {progress&&!season.closed&&<label>{t('seasonTarget')}
        <select value={progress.target??0} disabled={progress.saving} onChange={event=>progress.plan(Number(event.target.value))}>
          <option value={0}>{t('noTarget')}</option>
          {[3,6,8].map(n=><option key={n} value={n}>{t('seasonAimLabel',{weeks:n,points:n*10})}</option>)}
        </select>
        {!!progress.target&&<small>{t('seasonCount',{done:Math.min(progress.target,season.weeks.length),goal:progress.target})}</small>}
      </label>}
      {progress&&season.points>=60&&<button disabled={progress.saving} aria-pressed={worn}
        onClick={()=>progress.pin(worn?null:season.key)}>{t(worn?'unpinCup':'pinCup')}</button>}
      <details><summary>{t('seasonScoreProof')}</summary>
        <p>{t('soloRules')}</p>
        <p>{t('soloRulesMore')}</p><p>{t('seasonTieInfo')}</p>
        {season.weeks.length>0&&<ol>{season.weeks.map((week,i)=>
          <li key={week}>{formatted(week,i18n.language)} · {i<8?'+10':t('weekCap')}</li>)}</ol>}
      </details>
      <details><summary>{t('seasonCup')} · {records.filter(row=>row.points>=60).length}</summary>
        {records.filter(row=>row.points>=60).map(row=><p key={row.key}>{name(row.key)} · {t(divisions[row.tier]!)} · {row.points}/80</p>)}
        {!records.some(row=>row.points>=60)&&<p>{t('soloRules')}</p>}
      </details>
    </div>
  </section>
}

export function seasonHistory(book:Journal){
  const seasons=new Map<number,Set<string>>()
  for(const start of book.history.keys()){
    const key=quarter(start)
    const types=seasons.get(key)??new Set<string>()
    const event=eventFor(book,start)
    if(event.hits!==undefined) types.add(event.key)
    seasons.set(key,types)
  }
  return seasons
}

export function Seasons({book,previous=false}:{book:Journal,previous?:boolean}){
  const {t}=useTranslation()
  const seasons=seasonHistory(book)
  if(previous)seasons.delete(quarter(book.current))
  return <section className="seasonList">{!previous&&<p>{t('seasonRule')}</p>}
    {!seasons.size && <p>{t('noArchive')}</p>}
    {[...seasons].reverse().map(([key,types])=>{
      const id=Math.floor(key/4)+' / '+t('seasonLabel')+' '+(key%4+1)
      return <div className="seasonEntry" key={id}>
      <Medal motif="festival" tier={types.size>=3?2:0} locked={types.size<3}/>
      <div><small>{id} · {types.size}/4</small><h2>{t(types.size>=3?'tourTitle':'seasonGoal')}</h2>
        <details><summary>{t('seasonDetail')}</summary>
          <div className="seasonDots">{[...types].map(key=><span className="earned" key={key}>&#10003; {t(key+'Title')}</span>)}</div>
          <p>{t('seasonRule')}</p>
          {types.size===4&&<b>{t('constellation')}</b>}
        </details></div>
      {types.size>=3 && <span className="sticker wild">★ {id}</span>}
    </div>})}
  </section>
}

export function SeasonTour({book,open,expanded,weekly,privatePlay,progress}:{progress?:SeasonProgress,privatePlay?:boolean,weekly?:()=>void,book:Journal,open?:()=>void,expanded?:boolean}){
  const date=stamp(book.current)
  const boundary=Date.UTC(date.getUTCFullYear(),3*(1+Math.floor(date.getUTCMonth()/3)),1)/86400000
  // The next season starts on its first Monday.
  const remaining=boundary+(8-stamp(boundary).getUTCDay())%7-book.today
  const {t,i18n}=useTranslation()
  const history=seasonHistory(book)
  const designs=history.get(quarter(book.current))??new Set<string>()
  const name=t('seasonName',{season:quarter(book.current)%4+1,year:date.getUTCFullYear(),tour:t('seasonNow')})
  const complete=designs.size===4
  const goal=designs.size>=3?4:3
  const label=complete?'constellation':designs.size===3?'tourTitle':'seasonGoal'
  if(expanded){
    const receipts=[...book.history.keys()].filter(start=>quarter(start)===quarter(book.current))
      .map(start=>eventFor(book,start)).filter(event=>event.hits!==undefined)
    const earnedOn=(key:string)=>receipts.filter(event=>event.key===key).map(event=>
      <li key={event.start}>{formatted(event.hits!,i18n.language)}</li>)
    const current=eventFor(book,book.current)
    return <>
      <div className="tourBanner">
        <Medal motif="festival" tier={2} locked={designs.size<3}/>
        <div><small>{t('seasonLeft',{count:remaining})}</small>
          <h2>{name}</h2>
          {!privatePlay&&<b>{t('divisionFree')}</b>}
          <details><summary>{t('stampProof')}</summary>
            <p>{t('seasonRule')}</p>
            {!!designs.size&&<ul>{[...designs].map(key=><li key={key}>{t(key+'Title')}</li>)}</ul>}
          </details>
          <progress aria-label={t('seasonDetail')} max={3} value={Math.min(designs.size,3)}/>
          <strong>{t(designs.size>=3?'tourTitle':'seasonGoal')} &middot; {Math.min(3,designs.size)}/3</strong>
        </div>
      </div>
      <ol className="seasonPath" aria-label={t('seasonDetail')}>
        {['firstStamp','secondStamp','tourTitle','constellation'].map((key,i)=>
          <li key={key} className={designs.size>i?'reached':''} aria-current={designs.size===i?'step':undefined}>
            <b>{designs.size>i?'✓ ':''}{i+1}</b><span>{t(key)}</span>
          </li>)}
      </ol>
      <p>{t(complete?'allDesigns':designs.size===3?'bonusDesign':!designs.size?'firstDesign':'seasonNext')}</p>
      {current.hits===undefined&&!calendar(book).canJoin&&<p>{t('seasonUnavailable')}</p>}
      {weekly&&<button onClick={weekly}>{t(current.key+'Event')} &rarr;</button>}
      <details><summary>{t('seasonReset')}</summary><p>{t('rollover')}</p></details>
      {privatePlay&&<DivisionRecord book={book} progress={progress}/>}
      <h2>{t('seasonDetail')}</h2>
      <div className="designs">{(['ticket','mirrorWeek','pause','wild'] as const).map(key=>
        <div key={key} className={designs.has(key)?'collectedDesign':''}>
          <Medal motif={eventArt[key]} locked={!designs.has(key)}/>
          <small>{key===current.key?t('thisEvent')+' / ':''}{t(designs.has(key)?'unlocked':'locked')}</small>
          <details><summary>{t(key+'Title')}</summary>
          <p>{t(key+'Rule')}</p>
          {designs.has(key)&&<ul>{earnedOn(key)}</ul>}</details>
        </div>)}</div>
      <div className="tourPrize"><Medal motif="constellation" locked={designs.size<4}/>
        <div><small>{t('optional')} &middot; {t('seasonBook')} &middot; {designs.size}/4</small><h2>{t('constellation')}</h2><details><summary>{t(designs.size===4?'unlocked':'locked')}</summary><p>{t('constellationInfo')}</p></details></div>
      </div>
      <h2>{t('pastTours')}</h2><Seasons book={book} previous/>
    </>
  }
  if(open)return <section className="seasonTour">
    <div><h2>{name}</h2>
      <p>{t('divisionFree')}</p>
      <b>{t(label)} &middot; {designs.size} / {goal}</b>
      <progress aria-label={t('seasonDetail')} max={goal} value={designs.size}/>
      <div className="objectiveHead">{t('seasonLeft',{count:remaining})}
        <button className="link" onClick={open}>{t('seasons')} &rarr;</button>
      </div>
    </div>
  </section>
  return <section className="seasonTour">
    <Medal motif="festival" tier={designs.size>=3?2:0}/>
    <div><small>{t('seasonNow')} · {t('seasonLabel')} {quarter(book.current)%4+1}</small>
      <h2>{t(designs.size>=3?'tourTitle':'seasonGoal')}</h2>
      <b>{t('seasonDetail')} · {Math.min(3,designs.size)} / 3</b>
      <div className="seasonDots">{(['ticket','mirrorWeek','pause','wild'] as const).map(key=>
        <span key={key} className={designs.has(key)?'earned':''}>{designs.has(key)?'✓ ':'○ '}{t(key+'Title')}</span>)}</div>
      <details><summary>{t('seasonBook')}</summary><Seasons book={book}/></details>
    </div>
  </section>
}
