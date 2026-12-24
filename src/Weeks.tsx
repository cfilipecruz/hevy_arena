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

export function comparison(book:Journal,span:2|4|8,back:number,end=book.current) {
  const recent=end-7*span
  const former=recent-7*Math.max(span,back)
  const period=(from:number)=>Array.from({length:span},(_,i)=>book.history.get(from+i*7))
  const earlier=period(former),latest=period(recent)
  const before=earlier.filter(Boolean).length,after=latest.filter(Boolean).length
  const ready=end<=book.current && book.first!==undefined && monday(book.first)<=former && before>0
  return {former,recent,earlier,latest,before,after,ready,matched:ready&&after>=before}
}

export function Weeks({book,reactions,react,guided,seen,note,teamUp,aim,choose}:{teamUp:()=>void,aim?:number,choose:(goal?:number)=>void,guided:boolean,seen:string[],note:(key:string)=>void,book:Journal,reactions:Record<number,string>,react:(start:number,id:string)=>void}){
  const {t,i18n}=useTranslation()
  const [expanded,expand]=useState(false)
  const extras=['weeklyCard','versus','events']
  const next=extras.find(k=>!seen.includes(k)&&(k!=='versus'||comparison(book,2,2).ready)&&(k!=='weeklyCard'||book.history.size))
  const showAll=!guided||expanded||!next
  function visit(key:string){
    set(key);link(false);open(undefined)
    if(extras.includes(key))note(key)
  }
  const [mode,set]=useState('nowWeek')
  const [span,resize]=useState<2|4|8>(4)
  const [linked,link]=useState(false)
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
  const duel=comparison(book,span,back)
  const seal=current && comparison(book,4,4,current.start+7).matched
  const block=(from:number,items:(Week|undefined)[],label:string)=>{
    const active=items.filter((w):w is Week=>!!w)
    return <article>
      <small>{t(label)}</small><h3>{range(from,7*span)}</h3>
      <b>{active.length} / {span} · {t('active')}</b>
      <div className="punches">{items.map((w,i)=>w?
        <button key={i} aria-label={range(w.start)} title={range(w.start)} onClick={()=>{open(w.start);link(true);set('weeklyCard');note('weeklyCard')}}>✓ {i+1}</button>:
        <span key={i} aria-label={t('restWeek')+' '+range(from+i*7)} title={t('restWeek')}>– {i+1}</span>)}</div>
      <p>{active.reduce((sum,w)=>sum+w.xp,0)} XP · {t('recordCount',{count:active.reduce((sum,w)=>sum+w.awards.length,0)})}</p>
      {active.length>0&&<b>{t('identity')} · {t(active.at(-1)!.identity)}</b>}
    </article>
  }
  return <>
    <div className="pills questTabs">
      <button aria-pressed={!extras.includes(mode)} onClick={()=>visit('nowWeek')}>{t('soloQuests')}</button>
      {extras.filter(k=>showAll||seen.includes(k)||k===mode).map(id=>
        <button key={id} aria-pressed={id===mode} onClick={()=>visit(id)}>{t(id)}</button>)}
      {!showAll&&<button onClick={()=>expand(true)}>{t('exploreMore')} +</button>}
    </div>
    {mode!=='events'&&<div className="weekSwitch" role="group" aria-label={t('timeWindow')}>
      {['past','nowWeek','ahead'].map(k=><button key={k} aria-pressed={mode===k} onClick={()=>visit(k)}>{t(k)}</button>)}
    </div>}
    {!showAll&&mode==='nowWeek'&&next&&<button key={next} className="discovery" onClick={()=>visit(next)}>
      <small>✦ {t('nextTip')}</small> {t(next==='weeklyCard'?'discoverCard':next==='versus'?'discoverPast':'discoverEvent')} →</button>}
    {(mode==='past'||mode==='weeklyCard') && !!entries.length && <label>{t('history')}
      <select value={current?.start} onChange={e=>open(Number(e.target.value))}>
        {entries.map(w=><option key={w.start} value={w.start}>{range(w.start)}</option>)}
      </select>
    </label>}
    {mode==='events'?<Events book={book}/>:mode==='versus'?<>
      <div className="duelIntro">
        <div><small>{t('versus')}</small>
          <h2 aria-live="polite">{t(!duel.ready?'beginCompare':duel.after===duel.before?'matched':duel.matched?'beat':'different')}</h2>
          <p>{t(duel.ready?'compare':'sparse')}</p>
        </div><Medal motif={duel.matched?'bolt':'bag'} tier={1}/>
      </div>
      <div className="duelTools">
        <label>{t('spanLabel')}<select value={span} onChange={e=>{
          const next=Number(e.target.value) as 2|4|8
          resize(next)
          if(back===span||back<next)look(next)
        }}>{[2,4,8].map(n=><option key={n} value={n}>{t('weeksAgo',{count:n})}</option>)}</select></label>
        <label>{t('oldBlock')}<select value={back} onChange={e=>look(+e.target.value)}>
          {[span,13,26,52].map(n=><option key={n} value={n}>{t('weeksAgo',{count:n})}</option>)}
        </select></label>
      </div>
      {duel.ready?<><div className="duel" key={span+'-'+back}>
        {block(duel.former,duel.earlier,'thenLabel')}{block(duel.recent,duel.latest,'recentBlock')}
      </div><p>{t('openWeek')} {t('sealHint')}</p></>:<button onClick={()=>set('nowWeek')}>{t('goalAction')} →</button>}
    </>:mode==='weeklyCard'?current?<article key={current.start} className="paper">
      {linked&&<div><button onClick={()=>{link(false);set('versus')}}>← {t('backCompare')}</button></div>}
      <small>ARENA / {range(current.start)}</small>
      <h2>{t(current.days.length===1?'single':current.days.length===2?'doubleWeek':'fullWeek')}</h2>
      {seal&&<details className="syncSeal"><summary>✦ {t('matchSeal')}</summary><p>{t('matchDetail')}</p></details>}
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
      <div className="weekLabel"><h2>{range(start)}</h2><b>{t('questsStatus',{count:Math.min(basis.count,3)})}</b></div>
      <details><summary>{t('missionNote')}</summary><p>{mode==='ahead'?t('futureNote'):t('dates')}</p>
      <p>{basis.weeks?t('basis',basis):t('begin')}</p></details>
      <div className="panels trail" key={start}>{goals.map(goal=>{
        const complete=basis.count>=goal
        const title=t(missionKey(start,goal))
        const chosen=mode==='nowWeek'&&aim===goal
        return <section className={complete?'cleared':chosen?'chosen':''} key={goal}>
          <small>{complete?'✓ ':''}{t(complete?'done':mode==='past'?'ended':mode==='ahead'?'ahead':'ongoing')} · +{[100,25,10][goal-1]} XP</small>
          <h2>{title}</h2><p>{t('questDays',{count:goal})}</p>

          <progress aria-label={title} value={Math.min(goal,basis.count)} max={goal}/>
          <b>{Math.min(basis.count,goal)} / {goal}</b>
          {chosen&&<span className="chosenFlag">{t('questPlanned')}</span>}
          <details><summary>{t('proof')}</summary>

            <p>{t(goal===1?'startGoal':goal===basis.pace?'usual':goal>basis.pace?'stretch':'easy')}</p><p>{t('eligible')}</p><p>{t('explainCredit')}</p>
            {mode==='nowWeek'&&!complete&&<><button aria-pressed={chosen} onClick={()=>choose(chosen?undefined:goal)}>{t(chosen?'questPlanned':'pickAim')}</button>
              {chosen&&<p role="status">{t('aimSaved')}</p>}</>}
            {complete && <p>{t('earnedDate')} {date(book.history.get(start)!.days[goal-1]!)}</p>}
          </details>
        </section>
      })}</div>
      {!!extra.prior.length && <details className="optional"><summary>{t("echo")} · {t(extra.hit!==undefined?"done":"optional")}</summary>
        <p>{t("extra")} · {t("echoWon")}</p><p>{t("whyEcho")} {t("echoRule")}</p>
        <b>{extra.prior.map(d=>date(d+7)).join(" / ")}</b>
        <p>{extra.hit!==undefined?t("earnedDate")+" "+date(extra.hit):t("left")+" · 1"}</p></details>}
    </>}
    {mode==='nowWeek'&&<aside className="questBanner">
      <Medal motif="link" tier={1}/><div><h2>{t('questInvite')}</h2><p>{t('questTeaser')}</p></div>
      <button onClick={teamUp}>{t('openGroup')} →</button>
    </aside>}
  </>
}
