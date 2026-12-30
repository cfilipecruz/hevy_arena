import {Archive,Featured,FriendQuests,PastRace,Playbook,type Tracking} from './QuestBoard'
import {type Trial,useRoundClock} from './TeamRounds'
import {finished} from './team'
import {WeekStrip,weekdayShort,type DayChoice} from './WeekStrip'
import {calendar,plan} from './questPlan'
export {plan} from './questPlan'
import {BoardInbox} from './Inbox'
import {Network} from './Network'
import {scores} from './lab/progression'
import { Events,eventFor,Sticker } from './Events'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatted, monday, type Journal, type Week } from './journal'
import {XP} from './Player'
import { Medal } from './Medal'
import './weeks.css'

export function missionKey(start:number,goal:number) {
  return (Math.abs(Math.floor(start/7))%2?'g':'h')+goal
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

export type QuestEntry='goal'|'events'|'weeklyCard'

export function Weeks({deadline,planBy,savedGoals,forgetGoals,persistent,initialQuest,book,reactions,react,guided,seen,note,teamUp,trial,selectedDay,markDay,...tracking}:Tracking&DayChoice&{deadline?:number,planBy:(day:number)=>void,savedGoals:Record<number,number>,forgetGoals:()=>void,persistent:boolean,initialQuest?:QuestEntry,trial?:Trial,teamUp:()=>void,guided:boolean,seen:string[],note:(key:string)=>void,book:Journal,reactions:Record<number,string>,react:(start:number,id:string)=>void}){
  const {t,i18n}=useTranslation()
  const {aim,choose,following,follow}=tracking
  const practice=trial?.state?.rounds??[]
  const now=useRoundClock(practice)
  const playing=practice.filter(q=>!finished(q,now)).length
  const ended=practice.length-playing
  const extras=['weeklyCard','versus','events']
  const next=extras.find(k=>!seen.includes(k)&&(k!=='versus'||comparison(book,2,2).ready)&&(k!=='weeklyCard'||book.history.size))
  function reveal(){
    requestAnimationFrame(()=>{
      const tabs=document.querySelector<HTMLElement>('.questTabs')
      if(tabs&&tabs.getBoundingClientRect().top<60){
        tabs.scrollIntoView({block:'start'})
        tabs.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({preventScroll:true})
      }
    })
  }
  function recap(start:number){
    visit('weeklyCard');open(start)
  }
  function visit(key:string){
    set(key);link(false);open(undefined);reveal()
    if(extras.includes(key))note(key)
  }
  const [scene,turn]=useState(0)
  const [mode,set]=useState(initialQuest==='events'?'events':initialQuest==='weeklyCard'?'weeklyCard':'nowWeek')
  const [span,resize]=useState<2|4|8>(4)
  const [linked,link]=useState(false)
  const [back,look]=useState(4)
  const [selected,open]=useState<number|undefined>(initialQuest==='weeklyCard'?book.current:undefined)
  const weeks=[...book.history.values()].reverse()
  const past=weeks.filter(w=>w.start<book.current)
  const entries=mode==='past'?past:weeks
  const current=entries.find(w=>w.start===selected)??entries[0]
  const date=(d:number)=>formatted(d,i18n.language)
  const range=(d:number,span=7)=>date(d)+' – '+date(d+span-1)
  const start=mode==='ahead'?book.current+7:mode==='past'?current?.start??book.current:book.current
  const basis=plan(book,start)
  const extra=echo(book,start)
  const chapter=current&&[
    <div key="days"><h3>{t('days')}</h3>{current.days.map(day=><p key={day}>{date(day)}</p>)}</div>,
    <div key="xp"><h3>{t('identity')} · {t(current.identity)}</h3>
      <XP value={current.xp} gain/><p>{current.total.toLocaleString(i18n.language)} XP · {t('weekTotal')}</p></div>,
    <div key="rewards"><h3>{t('badgeLabel')} · {current.awards.length}</h3>
      {current.awards.map(award=><p key={award.id}>{t(award.motif)}</p>)}
      <p>{t('missionCount')} · {Math.min(3,current.days.length)}</p></div>
  ]
  const previous=current?entries[entries.indexOf(current)+1]:undefined
  const goals=[1,2,3]
  const week=calendar(book)
  const target=aim??week.target
  const jump=mode==='requests'||mode==='rounds'||mode==='roundArchive'?mode:undefined
  const tab=['past','weeklyCard','archive','roundArchive'].includes(mode)?'archive':jump?'friends':mode==='friends'||mode==='events'?mode:'nowWeek'
  const board={book,visit,recap}
  const duel=comparison(book,span,back)
  const seal=current && comparison(book,4,4,current.start+7).matched
  const block=(from:number,items:(Week|undefined)[],label:string)=>{
    const active=items.filter((w):w is Week=>!!w)
    return <article>
      <small>{t(label)}</small><h3>{range(from,7*span)}</h3>
      <b>{active.length} / {span} · {t('active')}</b>
      <div className="punches">{items.map((w,i)=>w?
        <button key={i} aria-label={range(w.start)} title={range(w.start)} onClick={()=>{open(w.start);link(true);set('weeklyCard');note('weeklyCard');reveal()}}>✓ {i+1}</button>:
        <span key={i} aria-label={t('restWeek')+' '+range(from+i*7)} title={t('restWeek')}>– {i+1}</span>)}</div>
      <p>{active.reduce((sum,w)=>sum+w.xp,0)} XP · {t('recordCount',{count:active.reduce((sum,w)=>sum+w.awards.length,0)})}</p>
      {active.length>0&&<b>{t('identity')} · {t(active.at(-1)!.identity)}</b>}
    </article>
  }
  return <div className={mode==='nowWeek'?'questLayout':'questView'}>
    <div className="pills questTabs" role="group" aria-label={t('missions')}>
      {(['nowWeek','friends','events','archive'] as const).map(key=>
        <button key={key} aria-pressed={tab===key} onClick={()=>visit(key)}>{t(key==='nowWeek'?'forYou':key==='archive'?'history':key)}</button>)}
    </div>
    {mode==='nowWeek'&&<>
      {week.basis.count<week.ceiling&&<label>{t('weeklyDifficulty')}
        <select value={aim&&aim>week.basis.count?aim:0} onChange={event=>choose(Number(event.target.value)||undefined)}>
          <option value={0}>{t('recommendedGoal')} · {t('questDays',{count:week.target})}</option>
          {goals.filter(goal=>goal>week.basis.count&&goal<=week.ceiling).map(goal=>
            <option key={goal} value={goal}>{t('questDays',{count:goal})} · {scores[goal-1]} XP</option>)}
        </select>
      </label>}
      {aim&&week.basis.count<aim&&<label>{t('weeklyDeadline')}
        <select value={deadline??book.current+6} onChange={event=>planBy(Number(event.target.value))}>
          {deadline!==undefined&&deadline<book.today&&<option disabled value={deadline}>{date(deadline)} · {t('ended')}</option>}
          {week.slots.filter(slot=>slot.day>=book.today&&
            week.basis.count+week.slots.filter(s=>s.open&&s.day<=slot.day).length>=aim
          ).map(slot=><option key={slot.day} value={slot.day}>{date(slot.day)}</option>)}
        </select>
        <small>{t('targetOnly')}</small>
      </label>}
      <Featured showRules={initialQuest==='goal'} {...tracking} book={book} goal={target} title={t(missionKey(start,target))} recap={recap}
        why={basis.weeks?t('basis',basis):t('begin')}/>
    </>}
    {['versus','ahead','weeklyCard','past'].includes(mode)&&<div className="weekTools">
      <button className="link" onClick={()=>visit('nowWeek')}>← {t('nowWeek')}</button>
      {weeks.length>0&&<button className="link" onClick={()=>visit('weeklyCard')}>{t('weeklyCard')}</button>}
      {mode!=='versus'&&past.length>0&&<button className="link" onClick={()=>visit('past')}>{t('past')}</button>}
      {mode!=='versus'&&<button className="link" onClick={()=>visit('ahead')}>{t('ahead')}</button>}
    </div>}
    {(mode==='past'||mode==='weeklyCard') && !!entries.length && <label>{t('history')}
      <select value={current?.start} onChange={e=>open(Number(e.target.value))}>
        {entries.map(w=><option key={w.start} value={w.start}>{range(w.start)}</option>)}
      </select>
    </label>}
    {jump?<><button className="link" onClick={()=>visit(jump==='roundArchive'?'archive':'nowWeek')}>← {t(jump==='roundArchive'?'history':'forYou')}</button>
      <Network key={jump} embedded entry={jump} initial=""/></>:mode==='archive'?<>
      <BoardInbox jump={visit} archive/>
      {!!ended&&<button className="teamReturn" onClick={()=>visit('friends')}><Medal motif="link"/>{t('practiceTag')} · {t('roundHistory')} · {ended} →</button>}
      <details className="recapGoals">
        <summary>{t('goalLog')} · {Object.keys(savedGoals).length}</summary>
        <p>{t('goalLogHint')}</p>
        {!Object.keys(savedGoals).length?<p>{t('noSavedGoals')}</p>:<>
          {Object.entries(savedGoals).sort(([a],[b])=>Number(b)-Number(a)).map(([key,goal])=>{
            const monday=Number(key)
            const record=book.history.get(monday)
            const count=record?.days.length??0
            return <article key={key}>
              <small>{range(monday)}</small>
              <h3>{t(missionKey(monday,goal))}</h3>
              <p>{t(count>=goal?'done':'ended')} · {Math.min(count,goal)} / {goal}</p>
              {record&&<button className="link" onClick={()=>recap(monday)}>{t('weeklyCard')}</button>}
              {goal>week.basis.count&&goal<=week.ceiling&&
                <button onClick={()=>{choose(goal);visit('nowWeek')}}>{t('repeatTarget')}</button>}
            </article>
          })}
          <button className="link" onClick={forgetGoals}>{t('forgetGoals')}</button>
        </>}
      </details>
      <Archive {...board}/>
    </>:mode==='friends'?<FriendQuests teamUp={teamUp} trial={trial}/>:mode==='events'?<Events book={book} following={following} follow={follow} recap={recap}/>:mode==='versus'?<>
      <PastRace ceiling={week.ceiling} book={book} visit={visit} choose={choose}/>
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
      {linked&&<div><button onClick={()=>{link(false);set('versus');reveal()}}>← {t('backCompare')}</button></div>}
      <small>ARENA / {range(current.start)}</small>
      <details onToggle={e=>{if(!e.currentTarget.open)turn(0)}}>
        <summary>{t('weekStory')}</summary>
        <div aria-live="polite">{chapter?.[scene]}</div>
        <div className="pills">
          <button disabled={!scene} onClick={()=>turn(scene-1)}>{t('visitBack')}</button>
          <span>{scene+1} / 3</span>
          <button onClick={()=>turn((scene+1)%3)}>{t(scene===2?'again':'visitContinue')}</button>
        </div>
      </details>
      <h2>{t(current.days.length===1?'single':current.days.length===2?'doubleWeek':'fullWeek')}</h2>
      {seal&&<details className="syncSeal"><summary>✦ {t('matchSeal')}</summary><p>{t('matchDetail')}</p></details>}
      {echo(book,current.start).hit!==undefined && <b>★ {t('echoWon')}</b>}
      {eventFor(book,current.start).hits!==undefined&&<div><Sticker event={eventFor(book,current.start)}/></div>}
      <div className="ribbon">{Array.from({length:7},(_,i)=><span key={i} className={current.days.includes(current.start+i)?'ink':''}>
        {current.days.includes(current.start+i)?'✓ ':''}{weekdayShort(current.start+i,i18n.language)}</span>)}</div>
      <div className="strip"><XP value={current.xp} gain/><b>{t('days')} · {current.days.length}</b><b>{t('missionCount')} · {Math.min(current.days.length,3)}</b></div>
      {current.start<book.current&&Math.min(3,current.days.length)>week.basis.count&&Math.min(3,current.days.length)<=week.ceiling&&
        <button onClick={()=>{choose(Math.min(3,current.days.length),current.start);visit('nowWeek')}}>{t('matchAgain')} →</button>}
      <details className="recapGoals" open={initialQuest==='weeklyCard'&&current.start===book.current}>
        <summary>{t('archiveWeeks')}</summary>
        {current.days.slice(0,3).map((day,i)=><div key={day}>
          <b>✓ {t(missionKey(current.start,i+1))}</b>
          <span>{date(day)} <XP value={scores[i]!} gain/></span>
        </div>)}
      </details>
      <p>{t('identity')} · {t(current.identity)} </p>
      {previous && previous.identity!==current.identity &&
        <p>{t('before')} · {t(previous.identity)}</p>}
      <p>{t(current.start===book.current?'through':'weekTotal')} · {current.total.toLocaleString(i18n.language)} XP</p>
      {current.awards.map(award=><div key={award.id} className="mini"><Medal motif={award.motif} tier={award.tier}/><b>{t(award.motif)}</b></div>)}
      <div className="pills" role="group" aria-label={t('reactions')}>
        {['applause','grit','surprise'].map(id=><button key={id} aria-pressed={reactions[current.start]===id}
          onClick={()=>react(current.start,reactions[current.start]===id?'':id)}>{t(id)}</button>)}
      </div><small>{t(persistent?'savedReaction':'privateReaction')}</small>
    </article>:<p>{t('noArchive')}</p>:mode==='past'&&!current?<p>{t('noPast')}</p>:<>
      <section className="weekPlan">
      <div className="weekLabel"><h2>{mode==='nowWeek'?t('road'):range(start)}</h2><b>{t('questsStatus',{count:Math.min(basis.count,3)})}</b></div>
      {mode==='nowWeek'&&<WeekStrip week={week} selectedDay={selectedDay} markDay={markDay}/>}
      {mode!=='nowWeek'&&<details><summary>{t('missionNote')}</summary><p>{mode==='ahead'?t('futureNote'):t('dates')}</p>
      <p>{basis.weeks?t('basis',basis):t('begin')}</p></details>}
      {mode==='nowWeek'&&<p className="questDeadline">{range(start)}</p>}
      <div className="panels trail" key={start}>{goals.map(goal=>{
        const complete=basis.count>=goal
        const unavailable=mode==='nowWeek'&&goal>week.ceiling
        const title=t(missionKey(start,goal))
        const chosen=mode==='nowWeek'&&aim===goal
        return <section className={complete?'cleared':chosen?'chosen':''} key={goal}>
          <details>
            <summary>
              <span className="dayIndex" aria-hidden="true">{complete?'✓':goal}</span>
              <span>{t('creditDay',{day:goal})}
                <span className={chosen&&!complete?'chosenFlag':'goalState'}>
                  {t(complete?'done':mode==='past'?'ended':mode==='ahead'?'ahead':unavailable?'nextChance':chosen?'questPlanned':'canPick')}
                </span>
              </span>
              <XP value={scores[goal-1]!} gain/>
            </summary>
            <div className="stepInfo"><Medal motif={goal===1?'bag':goal===2?'toast':'planet'} tier={goal-1}/>
            <h2>{title}</h2><p>{t('questDays',{count:goal})}</p>
            <progress aria-label={title} value={Math.min(goal,basis.count)} max={goal}/>
            <b>{Math.min(basis.count,goal)} / {goal}</b></div>

            <p>{t(goal===1?'startGoal':goal===basis.pace?'usual':goal>basis.pace?'stretch':'easy')}</p><p>{t('eligible')}</p><p>{t('explainCredit')}</p>
            {unavailable&&<p>{t('noRoom')}</p>}
            {mode==='nowWeek'&&!unavailable&&!complete&&<><button aria-pressed={chosen} onClick={()=>choose(chosen?undefined:goal)}>{t(chosen?'questPlanned':'pickAim')}</button>
              {chosen&&<p role="status">{t('aimSaved')}</p>}</>}
            {complete && <p>{t('earnedDate')} {date(book.history.get(start)!.days[goal-1]!)}</p>}
          </details>
        </section>
      })}</div>
      {!!extra.prior.length && <details className="optional"><summary>{t("echo")} · {t(extra.hit!==undefined?"done":"optional")}</summary>
        <p>{t("extra")} · {t("echoWon")}</p><p>{t("whyEcho")} {t("echoRule")}</p>
        <b>{extra.prior.map(d=>date(d+7)).join(" / ")}</b>
        <p>{extra.hit!==undefined?t("earnedDate")+" "+date(extra.hit):t("left")+" · 1"}</p></details>}
    {mode==='nowWeek'&&<div className="weekTools">
      <button className="link" onClick={()=>visit('ahead')}>{t('ahead')} →</button>
      {weeks.length>0&&<button className="link" onClick={()=>visit('weeklyCard')}>{t('weeklyCard')} →</button>}
    </div>}
      </section>
    </>}
    {mode==='nowWeek'&&<aside className="explore">
      {guided&&next&&<button key={next} className="discovery" onClick={()=>visit(next)}>
        <small>✦ {t('nextTip')}</small> {t(next==='weeklyCard'?'discoverCard':next==='versus'?'discoverPast':'discoverEvent')} →</button>}
      <BoardInbox jump={visit}/>
      {!!playing&&<button className="teamReturn" onClick={()=>visit('friends')}><Medal motif="link"/>{t('practiceReturn')} · {playing} →</button>}
      <Playbook {...board} following={following}/>
      <div className="questBanner">
        <Medal motif="link" tier={1}/><div><h2>{t('club')}</h2>
          <button onClick={()=>visit('friends')}>{t('createRound')} →</button>
          <button className="link" onClick={teamUp}>{t('openGroup')} →</button>
        </div>
      </div>
    </aside>}
  </div>
}
