import {rewards} from './rewardBook'
import {discovery} from './discovery'
import {totals,changes} from './visitTotals'
import {reminders,changeChoice,restoreChoices,type Choices,type Choice} from './choices'
import {Welcome,useVisit,type VisitAccess} from './Welcome'
import {createPortal} from 'react-dom'
import {useExampleMedals,type Evidence} from './earnedMedals'
import {EarnedArt} from './Medal'
import type {Practice} from './team'
import {InboxScope} from './Inbox'
import { Friends } from './Friends'
import { Ledger } from './Ledger'
import { scores } from './lab/progression'
import { Profile, RankHint, Story } from './Profile'
import { Weeks, missionKey, type QuestEntry } from './Weeks'
import { Collection } from './Collection'
import {calendar} from './questPlan'
import {eventFor, formatted,journal } from './journal'
import { useEffect, useMemo, useRef, useState } from 'react'
import { I18nextProvider, useTranslation } from 'react-i18next'
import {useDisplay,personalities as icons,XP} from './Player'
import { Medal, type Motif } from './Medal'
import {SeasonTour} from './Events'
import { examples, sample, rehearse, type portrait } from './portrait'
import './reveal.css'

import './studio.css'
import './journey.css'
import './navigation.css'
import './quests.css'
type Result = ReturnType<typeof portrait>
const primary=['home','collection','missions','seasons','friends'] as const
const destinations=[...primary,'profile'] as const
type Destination=typeof destinations[number]
type Page = 'intro'|'reveal'|Destination
const paths:Record<typeof primary[number],string>={
  home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  collection:'M5 3H10L14 10H9ZM14 6 16 3H21L16 10M18 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 13V17M10 15H14',
  missions:'M5 22V3M5 4Q9 1 13 4T21 4V14Q17 17 13 14T5 14',
  friends:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21V19A7 5 0 0 1 16 19V21M16 5a3 3 0 0 1 0 6M18 15Q22 16 22 21',
  seasons:'M4 3H20V19H4ZM8 1V6M16 1V6M4 9H20M9 14H15',
}
function Navigation({page,visit}:{page:Destination,visit:(page:Destination)=>void}){
  const {t}=useTranslation()
  return <nav className="dock" aria-label={t('navName')}>{primary.map(key=>
    <button type="button" key={key} aria-current={page===key?'page':undefined} onClick={()=>visit(key)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <path d={paths[key]}/>
      </svg>{t(key)}
    </button>)}</nav>
}

type Access={historyThrough?:number,vault?:boolean,connection?:{visit?:VisitAccess,checked:number,total:number,preferences?:boolean,zone?:string}}
export function Experience({result,expiry,connection,historyThrough,vault}:Access&{result:Result,expiry?:number}) {
  return <InboxScope><Journey connection={connection} vault={vault} historyThrough={historyThrough}
    personal data={result} expiry={expiry}/></InboxScope>
}

export function Demo() {
  const { t } = useTranslation()
  const [index,setIndex] = useState(0)
  const snapshot=useMemo(()=>sample(index),[index])
  return <>
    <div className="strip samples"><small>{t('showSample')}</small>
      <button className="link" onClick={()=>setIndex((index+1)%examples.length)}>{t('switchProfile')} ↻</button>
      {index!==examples.indexOf('veteran') && <button className="link" onClick={()=>setIndex(examples.indexOf('veteran'))}>{t('tryHistory',{defaultValue:'5Y'})}</button>}
    </div>
    <InboxScope key={index}><Journey example={examples[index]} personal={false} data={snapshot}/></InboxScope>
  </>
}

function Journey({data:base,example,connection,expiry,personal,historyThrough,vault}:Access&{example?:string,data:Result&{medals?:Evidence},expiry?:number,personal:boolean}) {
  const { t, i18n } = useTranslation()
  const rehearsalKey=personal||!example?undefined:'arena.replay.'+example
  const [practice,simulate]=useState<number|undefined>(()=>{
    if(!rehearsalKey)return
    try{
      const value=localStorage.getItem(rehearsalKey)
      if(value&&/^[0-3]$/.test(value))return Number(value)
    }catch{ /* Storage may be disabled. */ }
  })
  const data=useMemo(()=>personal||practice===undefined?base:rehearse(base,practice),[personal,base,practice])
  const {personality:id, sample:size, matches, days, weeks, missions} = data
  const ready = size>=4
  const storeKey='arena.discovery.'+(personal?'private':'example')
  const [tips,remember]=useState<string[]>(()=>{
    try {
      const flags=localStorage.getItem(storeKey)?.split(',')??[]
      return flags.filter(k=>['guided','direct','weeklyCard','versus','events','rankPath'].includes(k))
    }catch{return []}
  })
  const [guidance,setGuidance]=useState<boolean|undefined>(()=>{
    try{
      const value=localStorage.getItem('arena.guidance')
      if(value!==null)return value==='1'
    }catch{ /* Use the onboarding choice. */ }
  })
  const guided=guidance??tips.includes('guided')
  function preference(value:boolean){
    setGuidance(value)
    try{localStorage.setItem('arena.guidance',value?'1':'0')}catch{ /* Memory only. */ }
  }
  function note(key:string){
    remember(previous=>{
      const next=[...new Set([...previous.filter(k=>!['direct','guided'].includes(key)||!['direct','guided'].includes(k)),key])]
      try{localStorage.setItem(storeKey,next.join(','))}catch{ /* memory only */ }
      return next
    })
  }
  const [header,setHeader]=useState<HTMLElement|null>(null)
  useEffect(()=>setHeader(document.getElementById('arenaHeader')),[])
  const [questEntry,openQuest]=useState<QuestEntry>()
  const [entry,setEntry]=useState('yourStory')
  const [awardId,inspect]=useState<string>()
  const [demoVisit]=useState<VisitAccess|undefined>(()=>{
    if(personal||!example)return
    const demoKey='arena.sample.visit.'+example
    try{
      const cached=JSON.parse(localStorage.getItem(demoKey)??'null')
      return {demoKey,refresh:()=>{},view:{guard:example,version:cached?.version??0,day:data.today,revision:0,
        mode:cached||new URLSearchParams(location.search).has('medals')?'home':'first',
        settings:cached?.settings??{welcome:true,summary:true,celebrate:true},choices:cached?.choices??{}}}
    }catch{return}
  })
  const visit=useVisit(personal?connection?.visit:demoVisit)
  const [page,setPage] = useState<Page>(()=>{
    if(connection?.visit)return 'home'
    const query=new URLSearchParams(location.search)
    if(!personal&&query.has('demo')&&query.has('medals'))return 'collection'
    if(demoVisit)return 'home'
    if(personal && tips.includes("direct"))return "home"
    try { if(expiry && sessionStorage.getItem('arena.seen')===String(expiry)) return 'home' } catch { /* optional */ }
    return 'intro'
  })
  const [step,guide]=useState<'off'|'points'|'pin'|'mission'>('off')
  const focus = useRef<HTMLHeadingElement>(null)
  const inWelcome=!!visit&&visit.mode!=='home'
  const showing=useRef(false)
  useEffect(()=>{
    if(showing.current&&!inWelcome){
      focus.current?.focus({preventScroll:true})
      window.scrollTo(0,0)
    }
    showing.current=inWelcome
  },[inWelcome])
  useEffect(()=>{
    if(visit?.view.settings.celebrate!==false)return
    const root=document.documentElement
    root.classList.add('quietAwards')
    return ()=>root.classList.remove('quietAwards')
  },[visit?.view.settings.celebrate])
  const [privacy,openPrivacy]=useState<'manual'|'shared'>()
  const friendsFocus = useRef<HTMLDivElement>(null)
  const [temporary,setTemporary]=useState<Choices>(()=>{
    if(rehearsalKey&&practice!==undefined){
      try{return JSON.parse(localStorage.getItem(rehearsalKey+'.choices')??'{}')??{}}catch{return {}}
    }
    return {}
  })
  const [storageFailed,storageError]=useState(false)
  useEffect(()=>{
    if(!rehearsalKey)return
    try{
      if(practice===undefined){
        localStorage.removeItem(rehearsalKey)
        localStorage.removeItem(rehearsalKey+'.choices')
      }else{
        localStorage.setItem(rehearsalKey,String(practice))
        localStorage.setItem(rehearsalKey+'.choices',JSON.stringify(temporary))
      }
      storageError(false)
    }catch{storageError(true)}
  },[practice,rehearsalKey,temporary])
  const [day,markDay]=useState<number>()
  const [trial,updateTrial]=useState<Practice>()
  useEffect(()=>{
    // Only the destination is stored. History never contains an identity or training evidence.
    function restore(event:PopStateEvent){
      const key=event.state?.arenaPage
      if(!destinations.includes(key))return
      inspect(undefined)
      openQuest(undefined)
      guide('off');openPrivacy(undefined);setPage(key)
      requestAnimationFrame(()=>{(focus.current??friendsFocus.current)?.focus({preventScroll:true});window.scrollTo(0,0)})
    }
    window.addEventListener('popstate',restore)
    return ()=>window.removeEventListener('popstate',restore)
  },[])
  function go(to:Page,settings?:'manual'|'shared',quest?:QuestEntry) {
    openQuest(quest)
    if(to!=='collection')inspect(undefined)
    openPrivacy(settings)
    if (expiry && to!=='intro' && ready) {
      try { sessionStorage.setItem('arena.seen',String(expiry)) } catch { /* optional */ }
    }
    if(to==='intro'||(to==='home'&&page!=='reveal')||to==='profile')guide('off')
    if(to!=='intro'&&to!=='reveal'&&page!==to){
      const method=page==='intro'||page==='reveal'?'replaceState':'pushState'
      if(method==='pushState'&&!history.state?.arenaPage)history.replaceState({arenaPage:page},'')
      history[method]({arenaPage:to},'')
    }
    setPage(to)
    requestAnimationFrame(()=>{
      if(document.querySelector("dialog[open]"))return
      if(quest){
        const feature=document.querySelector<HTMLElement>(quest==='goal'?'.featureQuest':'.quests .paper')
        if(feature){
          feature.tabIndex=-1
          feature.focus({preventScroll:true})
          feature.scrollIntoView({block:'start'})
          return
        }
      }
      ;(focus.current??friendsFocus.current)?.focus({preventScroll:true})
      window.scrollTo(0,0)
    })
  }
  const synthetic=useExampleMedals(example,practice)
  const proof=personal?base.medals:synthetic
  const book=useMemo(()=>journal(data,proof?.earned),[data,proof])
  const medalLanguage=useMemo(()=>{
    if(!proof)return i18n
    const copy=i18n.cloneInstance({forkResourceStore:true,lng:i18n.language})
    copy.addResources('en','translation',proof.en)
    copy.addResources('pt-PT','translation',proof['pt-PT'])
    return copy
  },[proof,i18n,i18n.language])
  const durable=practice===undefined?visit:undefined
  const finding=discovery(data)
  const choices=restoreChoices(durable?.view.choices??temporary,book)
  const {aim:picked,following,reactions={},feedback={}}=choices
  const reviewStore=!!durable&&(personal?durable.view.shop===true:
    ['localhost','127.0.0.1'].includes(location.hostname))
  function selectChoice(choice:Choice){
    const changed=changeChoice(choices,choice,book,id,finding?.code,reviewStore)
    if(!changed)return
    if(durable)void durable.saveChoice(choice,changed)
    else setTemporary(changed)
  }
  const notices=reminders(book,choices)
  const noticeKey=notices.map(item=>item.key).join('|')
  const unread=noticeKey!==choices.read&&notices.length>0
  const reminderControls=<fieldset disabled={visit?.saving}>
    <legend>{t('weeklyAlerts')}</legend>
    <label><input type="checkbox" checked={!!choices.reminders} onChange={e=>selectChoice({kind:'reminders',enabled:e.target.checked})}/>
      {t('privateUpdates')}</label>
    <p>{t('notificationsLocal')}</p>
    {choices.reminders&&!notices.length&&<p>{t('nothingWeekly')}</p>}
    {choices.reminders&&<ul>{notices.map(item=><li key={item.key}>{t(item.text)} · {formatted(item.day,i18n.language)}</li>)}</ul>}
    {unread&&<button onClick={()=>selectChoice({kind:'read',key:noticeKey})}>{t('readUpdates')}</button>}
  </fieldset>
  const reviewed=finding&&choices.discovery===finding.code
  const detail=finding&&<>
    <p>{t(finding.label,{band:t(finding.band),amount:finding.amount})}</p>
    <details>
      <summary>{t('compareStarts')}</summary>
      {finding.windows.map((period,index)=><section key={period[0]!.day}>
        <h3>{t(index?'recentFour':'priorFour')}</h3>
        <p>{formatted(period[0]!.day,i18n.language)} – {formatted(period[3]!.day,i18n.language)}</p>
        {finding.bands.map((band,i)=><div className="audit" key={band}>
          <span>{t(band)}</span><b>{finding.counts[index]![i]} / 4</b>
        </div>)}
      </section>)}
      <p>{t('eligible')}</p>
      <button className="link" onClick={()=>go('missions',undefined,'weeklyCard')}>{t('weeklyCard')} →</button>
    </details>
    <button className="link" disabled={visit?.saving}
      onClick={()=>selectChoice({kind:'discovery',code:finding.code})}>{t(reviewed?'restoreInsight':'markInsight')}</button>
  </>
  const observation=ready&&<fieldset disabled={visit?.saving}>
    <legend>{t('fitQuestion')}</legend>
    <div className="pills">{['fits','miss'].map(answer=><button key={answer} aria-pressed={feedback[id]===answer}
      onClick={()=>selectChoice({kind:'feedback',identity:id,id:feedback[id]===answer?'':answer})}>{t(answer)}</button>)}</div>
    {feedback[id]==='miss'&&<p>{t('fitExplain')}</p>}
  </fieldset>
  const display=useDisplay(book,data.level,example)
  const n = (value:number)=>value.toLocaleString(i18n.language)
  const medals=book.collected
  const latest=medals[0]
  const artwork=new Map(display.cards.flatMap(card=>card.stages.map(stage=>[stage.id,card.stages[0]!.motif] as const)))
  const title = ready?t(id):t(days?'forming':'empty')
  const next = t('remaining',{count:4-size})
  const starts = data.calendar.slice(-size)
  const early = starts.filter(r=>r.hour<9).length
  const late = starts.filter(r=>r.hour>=18).length
  const fact = t(id+'Evidence',{matches,size,early,late,mid:size-early-late})
  const quip = id==='freestyle' && new Set(starts.map(r=>r.hour)).size<=2
    ? t('clockQuip') : t(id+'Humor'+(weeks%2))
  const evidence = <>
    <p>{t('rolling',{size,threshold:Math.ceil(size*2/3)})}</p>
    {data.evidence.map(pattern=><div key={pattern.id} className="audit">
      <span>{t(pattern.id+'Rule')}</span><b>{pattern.matches} / {size}</b>
    </div>)}
    <p>{t('eligible')}</p><Story data={data}/>
  </>
  const heading = {ref:focus,tabIndex:-1}
  const summary = <div className="record">
    <div><b>{n(days)}</b><small>{t('days')}</small></div>
    <div><b>{n(weeks)}</b><small>{t('active')}</small></div>
    <div><b>{n(medals.length)}</b><small>{t('badgeLabel')}</small></div>
  </div>
  const medal = ready ? <Medal motif={icons[id]!} legend={title}/> : <div className="forming" aria-hidden="true">{size} / 4</div>
  const identity = <>
    <small>{t(ready?'identity':'starting')}</small>
    <h1 className={title.split(' ').some(w=>w.length>10)?'long':''} {...heading}>{title}</h1>
    <b>{ready?fact:next}</b>
    <p>{ready?quip:t('eligible')}</p>
  </>
  if(visit&&visit.mode!=='home'){
    const identityCard={art:medal,copy:identity}
    const upcoming=book.upcoming[0]
    const mission=missions.find(m=>m.progress<m.target)
    return <EarnedArt.Provider value={proof?.art??{}}>
      <Welcome key={visit.mode+visit.view.guard} visit={visit} identity={identityCard} intro={[
        {art:<Medal motif="bag"/>,copy:<><h1>{t('yourStory')}</h1>{summary}<p>{t('eligible')}</p></>},
        identityCard,
        {art:<Medal motif="rise"/>,copy:<><h1>{t(data.rank)}</h1>
          <b>{t('current',{level:data.level})} · {n(data.xp)} XP</b>
          <p>{t('until',{xp:n(data.next-data.xp),level:data.level+1})}</p></>},
        {art:latest?<Medal motif={artwork.get(latest.id)??latest.motif} tier={latest.tier}/>:<Medal motif="bag" locked/>,
          copy:<><h1>{t('badgeLabel')} · {n(medals.length)}</h1>
            {latest?<><b>{medalLanguage.t(latest.motif)}</b><p>{formatted(latest.date!,i18n.language)}</p></>:<p>{t('emptyMedals')}</p>}
            <p>{t('delta_rewards')} · {n([...book.history.keys()].filter(start=>eventFor(book,start).hits!==undefined).length)}</p></>},
        {art:upcoming?<Medal motif={artwork.get(upcoming.id)??upcoming.motif} tier={upcoming.tier} locked/>:<Medal motif="bag"/>,
          copy:<><h1>{t('nextUnlock')}</h1>
            {upcoming&&<p>{medalLanguage.t(upcoming.motif)} · {medalLanguage.t(upcoming.motif+'Info',{count:upcoming.goal})}</p>}
            <b>{t('missions')} · {mission?t(mission.id)+' '+mission.progress+'/'+mission.target:t('weekWon')}</b></>}
      ]}/>
    </EarnedArt.Provider>
  }
  if(page==='intro' && ready) return <section className="hero ceremony">
    <div className="art cast"><Medal motif="bag"/><Medal motif="rise" tier={0}/><Medal motif="daylight"/></div>
    <div className="copy"><small>{t('guideLabel')}</small>
      <h1 {...heading}>{t('mystery')}</h1>
      <p>{t('welcome')}</p>
      <button onClick={()=>{note('guided');guide('points');go('reveal')}}>{t('discover')} →</button>
      <button className="link" onClick={()=>{note('direct');guide('off');go('home')}}>{t('skip')}</button>
    </div>
  </section>
  if(page==='reveal' && ready) return <section className="hero ceremony unveiled">
    <div className="art" key="unveiled">{medal}</div>
    <div className="copy">{identity}{summary}
      <button onClick={()=>go('home')}>{t('enter')} →</button>
    </div>
  </section>
  const week=calendar(book)
  const selectedDay=week.slots.find(s=>s.day===day&&s.open)?.day
  const aim=picked?.week===book.current&&picked.goal<=week.ceiling?picked.goal:undefined
  const goal=aim??week.target
  const target=missions.find(m=>m.target===goal&&m.progress<m.target)
  const nextAward=book.upcoming[0]
  const completedDays=Math.min(scores.length,week.basis.count)
  const weeklyXP=book.history.get(book.current)?.xp??0
  const nextCredit=scores[completedDays]
  const reason=nextCredit===undefined?t('rest'):week.basis.count===week.ceiling?t('calendarFull'):
    t('return',{xp:nextCredit})
  const recap=!target&&completedDays>0
  function visitGoal(){
    guide('off')
    const quest=target?'goal':recap?'weeklyCard':undefined
    go('missions',undefined,quest)
  }
  return <I18nextProvider i18n={medalLanguage}><EarnedArt.Provider value={proof?.art??{}}>
    {header&&createPortal(<button className="avatarJump" aria-label={t('profile')} aria-current={page==='profile'?'page':undefined}
      onClick={()=>{setEntry('yourStory');guide('off');go('profile')}}>
      <Medal motif={display.avatar?.motif??icons[data.personality]??'bag'}/><span>{display.alias.trim()||t('profile')}</span>
    </button>,header)}
    <Navigation page={page==='intro'||page==='reveal'?'home':page} visit={key=>{inspect(undefined);guide('off');go(key)}}/>
    {storageFailed&&<p role="alert">{t('visitFailed')}</p>}
    {page!=='profile'&&practice===undefined&&visit?.feedback}
    {step!=='off'&&<aside className="coach">
      <div><small>{t(step==='points'?'rank':step==='pin'?'collection':'weekly')}</small>
      <p>{t(step==='points'?'guideXP':step==='pin'?'guideMission':'guideEnd')}</p></div>
      {step==='points'&&<button onClick={()=>{guide('pin');go('collection')}}>{t('firstPin')} →</button>}
      {step==='pin'&&<button onClick={()=>{guide('mission');go('missions')}}>{t('firstMission')} →</button>}
      <button className="link" onClick={()=>guide('off')}>{t('dismiss')}</button>
    </aside>}
    {page==='seasons'?<div className="tourPage"><h1 {...heading}>{t('seasons')}</h1>
      <SeasonTour book={book} progress={durable?{wearing:choices.trophy,target:choices.seasonTarget?.weeks,
        plan:weeks=>selectChoice({kind:'seasonAim',weeks}),pin:key=>selectChoice({kind:'trophy',key}),saving:durable.saving}:undefined} privatePlay={!personal||!!connection?.visit} expanded weekly={()=>go('missions',undefined,'events')}/>
    </div>:page==='friends'?<div className="socialScreen" tabIndex={-1} ref={friendsFocus}><Friends privacy={privacy}/></div>:page==='profile'?<section className="myProfile"><h1 {...heading}>{t('profile')}</h1>
      <Profile trophy={choices.trophy} seasons={()=>go('seasons')} shop={reviewStore?{state:rewards(book,choices.inventory),select:selectChoice,busy:!!durable?.saving}:undefined} key={entry} entry={entry} language={lng=>void i18n.changeLanguage(lng)} vault={vault} guided={guided} connection={connection} preference={preference} seen={tips} note={note} data={data} book={book} display={display} replay={()=>visit?visit.replay():go('intro')} friends={mode=>go('friends',mode)} personal={personal} visitControls={visit?<>{visit.controls}{reminderControls}</>:undefined} live={!!expiry}/>
    </section>:page==='collection' ? <section><h1 {...heading}>{t('badgeLabel')}</h1>
      <Collection awardId={awardId} vault={!!expiry&&vault} historyThrough={historyThrough} first={step==='pin'} book={book} display={display}/>
    </section> : page==='missions' ? <section className="quests">
      <div className="boardTop">
        <h1 {...heading}>{t('missions')}</h1>
        {!personal&&<div className="demoTools">
          {practice!==undefined&&practice<3&&<button onClick={()=>{
            const next=rehearse(base,practice+1)
            visit?.workout(changes(totals(next,journal(next)),totals(data,journal(data)),1,false))
            simulate(practice+1)
          }}>{t('demoDay')} +</button>}
          <button className="link" onClick={()=>{setTemporary({});markDay(undefined);simulate(practice===undefined?0:undefined)}}>{t(practice===undefined?'demoWeek':'demoExit')} ↻</button>
        </div>}
      </div>
      <fieldset disabled={visit?.saving} style={{border:0,padding:0,margin:0,minWidth:0}}>
      <Weeks deadline={picked?.deadline} planBy={day=>selectChoice({kind:'deadline',day})} savedGoals={choices.goals??{}} forgetGoals={()=>selectChoice({kind:'forgetGoals'})} persistent={!!durable||!!rehearsalKey&&!storageFailed} initialQuest={questEntry} selectedDay={selectedDay} markDay={markDay} trial={personal?undefined:{state:trial,update:updateTrial}} aim={aim} from={aim?picked?.from:undefined} following={following} follow={start=>selectChoice({kind:'event',track:start!==undefined})} choose={(goal,from)=>selectChoice({kind:'goal',goal:goal??0,from})} teamUp={()=>{guide('off');go('friends')}} guided={guided} seen={tips} note={note} book={book} reactions={reactions} react={(start,id)=>selectChoice({kind:'reaction',week:start,id})}/>
      </fieldset>
    </section> : <>
      <section className="compactIdentity">
        <div className="art">{medal}</div>
        <div className="copy"><h1 className={title.split(' ').some(word=>word.length>10)?'long':''} {...heading}>{title}</h1>
          <p>{ready?quip:next}</p>
          {ready && <details><summary>{t('proof')}</summary><b>{fact}</b>{evidence}</details>}
          {finding&&(reviewed?<details><summary>{t('reviewedInsight')}</summary>{detail}</details>:detail)}
          {feedback[id]?<details><summary>{t('fitQuestion')} · {t(feedback[id]!)}</summary>{observation}</details>:observation}

        </div>
      </section>
      <div className="dashboard arenaFeed">
        <section className="objective">
          <Medal motif={target?goal===1?'bag':goal===2?'toast':'planet':'festival'} tier={target?goal-1:0}/>
          <div>
            <div className="objectiveHead"><small>{t('weekly')}</small>
              <XP gain={!!target} value={target?scores[target.target-1]!:weeklyXP}/>
            </div>
            <h2>{t(target?missionKey(book.current,target.target):recap?'weekWon':'weekClosed')}</h2>
            {target&&completedDays>0&&<p>{t('creditedWeek',{xp:n(weeklyXP)})}</p>}
            {target&&!completedDays&&data.days>0&&<p>{t('quietWeek')}</p>}
            {target?<><b>{t('missionProgress',{done:target.progress,goal:target.target})}</b>
              <div className="segments" aria-hidden="true">{missions.slice(0,target.target).map(m=>
                <span key={m.id} className={m.target===m.progress?'lit':''}/>)}</div>
            </>:<>
              {recap&&<b>{t(missionKey(book.current,goal))} &middot; {t('missionProgress',{done:goal,goal})}</b>}
              <p>{reason}</p>
            </>}
            {unread&&<details><summary>{t('weeklyAlerts')} · {notices.length}</summary>{reminderControls}</details>}
            {target&&selectedDay!==undefined&&<p className="plannedDate">&diams; {t('planDate',{date:formatted(selectedDay,i18n.language)})}</p>}
            <button onClick={visitGoal}>
              {t(target?'goalAction':recap?'openRecap':'missions')} &rarr;
            </button>
          </div>
        </section>
        <section className="reward">
          {nextAward&&<button className="mini nextPin" onClick={()=>{inspect(nextAward.id);guide('off');go('collection')}}><Medal motif={artwork.get(nextAward.id)??nextAward.motif} tier={nextAward.tier}/><div>
            <small>{t('nextUnlock')} · {Math.min(nextAward.goal,nextAward.value)}/{nextAward.goal}</small>
            <b>{medalLanguage.t(nextAward.motif)}</b>
            <span>{medalLanguage.t(nextAward.motif+'Info',{count:nextAward.goal})+(nextAward.family&&nextAward.tier===3?' '+t('threeYears'):'')}</span>
            <span>{t("leftGoal",{count:Math.max(0,nextAward.goal-nextAward.value)})} &rarr;</span>
            <progress aria-label={t('progressAward')} value={Math.min(nextAward.value,nextAward.goal)} max={nextAward.goal}/>
          </div></button>}
          {latest && <button className="mini" onClick={()=>{inspect(latest.id);guide('off');go('collection')}}><Medal motif={artwork.get(latest.id)??latest.motif} tier={latest.tier}/><div>
            <small>{t(latest.date!>=book.current?'freshMedal':'recentMedal')}</small><b>{medalLanguage.t(latest.motif)}</b><span>{formatted(latest.date!,i18n.language)} &rarr;</span></div></button>}
          <button onClick={()=>{guide('off');go('collection')}}>{t('viewAll')} →</button>
        </section>
        <div className="progressPair">
          <SeasonTour book={book} open={()=>go('seasons')}/>
          <section className="levelPanel">
          <div className="objectiveHead"><small>{t('lifetime')} · {t('current',{level:data.level})}</small><XP value={data.xp}/></div>
          <h2>{t(data.rank)}</h2>
          <p>{t('until',{xp:n(data.next-data.xp),level:data.level+1})}</p>
          <progress aria-label={t('rank')} value={data.xp-data.floor} max={data.next-data.floor}/>
          <button className="link" onClick={()=>{setEntry('rankPath');go('profile')}}>{t('rankPath')} &rarr;</button>
          <div className="levelLinks"><details><summary>{t('breakdown')}</summary>
            <RankHint data={data}/><p>{t('allocation')}</p>
            {data.credits.map(({value,count},i)=><div className="audit" key={value}>
              <span>{t('creditDay',{day:i+1})} · {n(count)} × {value}</span><b>{n(count*value)} XP</b>
            </div>)}
          </details>
          <Ledger book={book}/></div>
        </section>
        </div>
      </div>
    </>}

  </EarnedArt.Provider></I18nextProvider>
}
