import { Events,eventFor,Sticker } from './Events'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatted, monday, type Journal, type Week } from './journal'
import { Medal } from './Medal'
import './weeks.css'

export function missionKey(start:number,goal:number) {
  return (Math.abs(Math.floor(start/7))%2?'g':'h')+goal
}

export function plan(book:Journal,start:number) {
  const prior=[1,2,3,4].map(i=>book.history.get(start-7*i)?.days.length??0)
  const days=prior.reduce((a,b)=>a+b,0)
  const weeks=prior.filter(Boolean).length
  const pace=weeks?Math.min(3,Math.round(days/weeks)):1
  const count=book.history.get(start)?.days.length??0
  return {pace,days,weeks,count}
}

function echo(book:Journal,start:number) {
  const prior=book.history.get(start-7)?.days??[]
  const days=book.history.get(start)?.days??[]
  return {prior,hit:days.find(day=>prior.includes(day-7))}
}

export function Weeks({book,reactions,react}:{book:Journal,reactions:Record<number,string>,react:(start:number,id:string)=>void}){
  const {t,i18n}=useTranslation()
  const [mode,set]=useState('nowWeek')
  const [back,look]=useState(4)
  const [selected,open]=useState<number>()
  const weeks=[...book.history.values()].reverse()
  const past=weeks.filter(w=>w.start<book.current)
  const entries=mode==='past'?past:weeks
  const current=entries.find(w=>w.start===selected)??entries[0]
  const date=(d:number)=>formatted(d,i18n.language)
  const range=(d:number,span=7)=>date(d)+' – '+date(d+span-1)
  const start=mode==='ahead'?book.current+7:mode==='past'?current?.start??book.current:book.current
  const basis=plan(book,start)
  const extra=echo(book,start)
  const previous=current?entries[entries.indexOf(current)+1]:undefined
  const goals=[1,2,3]
  const recent=book.current-28
  const former=recent-7*back
  const stats=(from:number)=>weeks.filter(w=>w.start>=from&&w.start<from+28)
  const a=stats(former),b=stats(recent)
  const challengeReady=book.first!==undefined && monday(book.first)<=former && a.length>0
  const block=(from:number,items:Week[])=><section>
    <small>{range(from,28)}</small><h2>{items.length} / 4 · {t('active')}</h2>
    <progress aria-label={range(from,28)} value={items.length} max={4}/>
    <p>{items.reduce((s,w)=>s+w.days.length,0)} · {t('days')}</p>
    {items.map(w=><button className="link" key={w.start} onClick={()=>{open(w.start);set('weeklyCard')}}>{date(w.start)} ↗</button>)}
  </section>
  return <>
    <div className="pills">{['nowWeek','past','ahead','versus','weeklyCard','events'].map(id=>
      <button key={id} aria-pressed={id===mode} onClick={()=>{set(id);open(undefined)}}>{t(id)}</button>)}</div>
    {(mode==='past'||mode==='weeklyCard') && !!entries.length && <label>{t('history')}
      <select value={current?.start} onChange={e=>open(Number(e.target.value))}>
        {entries.map(w=><option key={w.start} value={w.start}>{range(w.start)}</option>)}
      </select>
    </label>}
    {mode==='events'?<Events book={book}/>:mode==='versus'?<>
      <p>{t('compare')}</p>
      <label>{t('oldBlock')}<select value={back} onChange={e=>look(+e.target.value)}>
        {[4,13,26,52].map(n=><option key={n} value={n}>{t('weeksAgo',{count:n})}</option>)}
      </select></label>
      {challengeReady?<><h2>{t(a.length===b.length?'matched':b.length>a.length?'beat':'different')}</h2>
        <div className="panels">{block(former,a)}{block(recent,b)}</div></>:<p>{t('sparse')}</p>}
    </>:mode==='weeklyCard'?current?<article key={current.start} className="paper">
      <small>ARENA / {range(current.start)}</small>
      <h2>{t(current.days.length===1?'single':current.days.length===2?'doubleWeek':'fullWeek')}</h2>
      {echo(book,current.start).hit!==undefined && <b>★ {t('echoWon')}</b>}
      {eventFor(book,current.start).hits!==undefined&&<div><Sticker event={eventFor(book,current.start)}/></div>}
      <div className="ribbon">{Array.from({length:7},(_,i)=><span key={i} className={current.days.includes(current.start+i)?'ink':''}>
        {current.days.includes(current.start+i)?'✓ ':''}{new Intl.DateTimeFormat(i18n.language,{timeZone:'UTC',weekday:'short'}).format((current.start+i)*86400000)}</span>)}</div>
      <div className="strip"><b>+{current.xp} XP</b><b>{t('days')} · {current.days.length}</b><b>{t('missionCount')} · {Math.min(current.days.length,3)}</b></div>
      <p>{t('identity')} · {t(current.identity)} </p>
      {previous && previous.identity!==current.identity &&
        <p>{t('before')} · {t(previous.identity)}</p>}
      <p>{t(current.start===book.current?'through':'weekTotal')} · {current.total.toLocaleString(i18n.language)} XP</p>
      {current.awards.map(award=><div key={award.id} className="mini"><Medal motif={award.motif} tier={award.tier}/><b>{t(award.motif)}</b></div>)}
      <div className="pills" role="group" aria-label={t('reactions')}>
        {['applause','grit','surprise'].map(id=><button key={id} aria-pressed={reactions[current.start]===id}
          onClick={()=>react(current.start,reactions[current.start]===id?'':id)}>{t(id)}</button>)}
      </div><small>{t('privateReaction')}</small>
    </article>:<p>{t('noArchive')}</p>:mode==='past'&&!current?<p>{t('noPast')}</p>:<>
      <h2>{range(start)}</h2>
      <p>{mode==='ahead'?t('futureNote'):t('dates')}</p>
      <p>{basis.weeks?t('basis',basis):t('begin')}</p>
      <div className="panels trail" key={start}>{goals.map(goal=>{
        const complete=basis.count>=goal
        const title=t(missionKey(start,goal))
        return <section className={complete?'cleared':''} key={goal}>
          <small>{complete?'✓ ':''}{t(complete?'done':mode==='past'?'ended':mode==='ahead'?'ahead':'ongoing')} · +{[100,25,10][goal-1]} XP</small>
          <h2>{title}</h2><p>{t('targetDays',{goal})}</p>
          <small>{Math.min(goal,basis.count)} / {goal}</small>
          <p>{t(goal===1?'startGoal':goal===basis.pace?'usual':goal>basis.pace?'stretch':'easy')}</p>
          <progress aria-label={title} value={Math.min(goal,basis.count)} max={goal}/>
          <b>{t('left')} · {Math.max(0,goal-basis.count)}</b>
          <details><summary>{t('proof')}</summary>

            <p>{t('eligible')}</p><p>{t('explainCredit')}</p>
            {complete && <p>{t('earnedDate')} {date(book.history.get(start)!.days[goal-1]!)}</p>}
          </details>
        </section>
      })}</div>
      {!!extra.prior.length && <details className="optional"><summary>{t("echo")} · {t(extra.hit!==undefined?"done":"optional")}</summary>
        <p>{t("extra")} · {t("echoWon")}</p><p>{t("whyEcho")} {t("echoRule")}</p>
        <b>{extra.prior.map(d=>date(d+7)).join(" / ")}</b>
        <p>{extra.hit!==undefined?t("earnedDate")+" "+date(extra.hit):t("left")+" · 1"}</p></details>}
    </>}
  </>
}
