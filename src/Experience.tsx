import type {Practice} from './team'
import {InboxScope} from './Inbox'
import {Ribbon,useStudio} from './Studio'
import { Friends } from './Friends'
import { Ledger } from './Ledger'
import { scores } from './lab/progression'
import { Profile, RankHint, Story } from './Profile'
import { Weeks, missionKey } from './Weeks'
import { Collection } from './Collection'
import {calendar} from './questPlan'
import { formatted,journal } from './journal'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {useDisplay,personalities as icons,XP} from './Player'
import { Medal, type Motif } from './Medal'
import { examples, sample, rehearse, type portrait } from './portrait'
import './reveal.css'

import './studio.css'
import './journey.css'
import './navigation.css'
import './quests.css'
type Result = ReturnType<typeof portrait>
const destinations=['home','collection','missions','friends','profile'] as const
type Destination=typeof destinations[number]
type Page = 'intro'|'reveal'|Destination
const paths:Record<Destination,string>={
  home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  collection:'M5 3H10L14 10H9ZM14 6 16 3H21L16 10M18 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 13V17M10 15H14',
  missions:'M5 22V3M5 4Q9 1 13 4T21 4V14Q17 17 13 14T5 14',
  friends:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21V19A7 5 0 0 1 16 19V21M16 5a3 3 0 0 1 0 6M18 15Q22 16 22 21',
  profile:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21V19A8 5 0 0 1 20 19V21Z',
}
function Navigation({page,visit}:{page:Destination,visit:(page:Destination)=>void}){
  const {t}=useTranslation()
  return <nav className="dock" aria-label={t('navName')}>{destinations.map(key=>
    <button type="button" key={key} aria-current={page===key?'page':undefined} onClick={()=>visit(key)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <path d={paths[key]}/>
      </svg>{t(key)}
    </button>)}</nav>
}

import type {AccountControls} from './account'
type Access={account?:AccountControls,historyThrough?:number,vault?:boolean,connection?:{checked:number,total:number}}
export function Experience({result,account,expiry,connection,historyThrough,vault}:Access&{result?:Result,expiry?:number}) {
  const { t } = useTranslation()
  const [index,setIndex] = useState(0)
  const snapshot=useMemo(()=>result??sample(index),[index,result])
  return <>
    {!result&&<div className="strip samples"><small>{t('showSample')}</small>
      <button className="link" onClick={()=>setIndex((index+1)%examples.length)}>{t('switchProfile')} ↻</button>
      {index!==examples.indexOf('veteran') && <button className="link" onClick={()=>setIndex(examples.indexOf('veteran'))}>{t('tryHistory',{defaultValue:'5Y'})}</button>}
    </div>}
    <InboxScope key={index}><Journey account={account} connection={connection} example={result?undefined:examples[index]} vault={vault} historyThrough={historyThrough} key={account?'account':index} personal={!!result} data={snapshot} expiry={expiry}/></InboxScope>
  </>
}

function Journey({data:base,account,example,connection,expiry,personal,historyThrough,vault}:Access&{example?:string,data:Result,expiry?:number,personal:boolean}) {
  const { t, i18n } = useTranslation()
  const [practice,simulate]=useState<number>()
  const data=useMemo(()=>personal||practice===undefined?base:rehearse(base,practice),[personal,base,practice])
  const {personality:id, sample:size, matches, days, weeks, missions} = data
  const ready = size>=4
  const storeKey='arena.discovery.'+(personal?'private':'example')
  const [localTips,remember]=useState<string[]>(()=>{
    if(personal)return []
    try {
      const flags=localStorage.getItem(storeKey)?.split(',')??[]
      return flags.filter(k=>['guided','direct','weeklyCard','versus','events','rankPath'].includes(k))
    }catch{return []}
  })
  const tips=account?.view.state.seen??localTips
  const [guidance,setGuidance]=useState<boolean|undefined>(()=>{
    if(personal)return
    try{
      const value=localStorage.getItem('arena.guidance')
      if(value!==null)return value==='1'
    }catch{ /* Use the onboarding choice. */ }
  })
  const guided=account?.view.state.guided??guidance??tips.includes('guided')
  function preference(value:boolean){
    if(account)return account.set('guided',value)
    setGuidance(value)
    if(!personal)try{localStorage.setItem('arena.guidance',value?'1':'0')}catch{ /* Memory only. */ }
  }
  function note(key:string){
    if(account){if(!tips.includes(key))account.set('seen',key);return}
    remember(previous=>{
      const next=[...new Set([...previous.filter(k=>!['direct','guided'].includes(key)||!['direct','guided'].includes(k)),key])]
      if(!personal)try{localStorage.setItem(storeKey,next.join(','))}catch{ /* memory only */ }
      return next
    })
  }
  const [page,setPage] = useState<Page>(()=>{
    if(account&&tips.some(k=>k==='direct'||k==='guided'))return 'home'
    if(personal && tips.includes("direct"))return "home"
    try { if(expiry && sessionStorage.getItem('arena.seen')===String(expiry)) return 'home' } catch { /* optional */ }
    return 'intro'
  })
  const [step,guide]=useState<'off'|'points'|'pin'|'mission'>('off')
  const focus = useRef<HTMLHeadingElement>(null)
  const [privacy,openPrivacy]=useState<'manual'|'shared'>()
  const friendsFocus = useRef<HTMLDivElement>(null)
  const [openCard,replayCard]=useState(false)
  const [localTarget,pick]=useState<{week:number,goal:number,from?:number}>()
  const picked=account?.view.state.aim??localTarget
  const [day,markDay]=useState<number>()
  const [trial,updateTrial]=useState<Practice>()

  const [following,follow]=useState<number>()
  useEffect(()=>{
    // Only the destination is stored. History never contains an identity or training evidence.
    function restore(event:PopStateEvent){
      const key=event.state?.arenaPage
      if(!destinations.includes(key))return
      guide('off');openPrivacy(undefined);setPage(key)
      requestAnimationFrame(()=>{(focus.current??friendsFocus.current)?.focus({preventScroll:true});window.scrollTo(0,0)})
    }
    window.addEventListener('popstate',restore)
    return ()=>window.removeEventListener('popstate',restore)
  },[])
  function go(to:Page,settings?:'manual'|'shared') {
    replayCard(false)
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
      ;(focus.current??friendsFocus.current)?.focus({preventScroll:true})
      window.scrollTo(0,0)
    })
  }
  const book=useMemo(()=>journal(data),[data])
  const studio=useStudio(personal&&!account?undefined:book,data.level,trial,account)
  const [reactions,save]=useState<Record<number,string>>({})
  const display=useDisplay(example,account)
  const {pin,wear}=display
  const n = (value:number)=>value.toLocaleString(i18n.language)
  const medals=book.collected
  const title = ready?t(id):t(days?'forming':'empty')
  const next = t('remaining',{count:4-size})
  const starts = data.calendar.slice(-size)
  const early = starts.filter(r=>r.hour<9).length
  const late = starts.filter(r=>r.hour>=18).length
  const fact = t(id+'Evidence',{matches,size,early,late,mid:size-early-late})
  const quip = id==='freestyle' && new Set(starts.map(r=>r.hour)).size<=2
    ? t('clockQuip') : t(id+'Humor'+(weeks%2))
  const evidence = <details>
    <summary>{t('proof')}</summary>
    <p>{t('rolling',{size,threshold:Math.ceil(size*2/3)})}</p>
    {data.evidence.map(pattern=><div key={pattern.id} className="audit">
      <span>{t(pattern.id+'Rule')}</span><b>{pattern.matches} / {size}</b>
    </div>)}
    <p>{t('eligible')}</p><Story data={data}/>
  </details>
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
  const target=missions.find(m=>m.target===(aim??week.target)&&m.progress<m.target)
  const nextAward=book.upcoming[0]
  const reason=week.basis.count>=3?t('rest'):week.basis.count===week.ceiling?t('calendarFull'):
    t('return',{xp:scores[week.basis.count]})
  return <>
    <Navigation page={page==='intro'||page==='reveal'?'home':page} visit={key=>{guide('off');go(key)}}/>
    {step!=='off'&&<aside className="coach">
      <div><small>{t(step==='points'?'rank':step==='pin'?'collection':'weekly')}</small>
      <p>{t(step==='points'?'guideXP':step==='pin'?'guideMission':'guideEnd')}</p></div>
      {step==='points'&&<button onClick={()=>{guide('pin');go('collection')}}>{t('firstPin')} →</button>}
      {step==='pin'&&<button onClick={()=>{guide('mission');go('missions')}}>{t('firstMission')} →</button>}
      <button className="link" onClick={()=>guide('off')}>{t('dismiss')}</button>
    </aside>}
    {page==='friends'?<div className="socialScreen" tabIndex={-1} ref={friendsFocus}><Friends privacy={privacy}/></div>:page==='profile'?<section className="myProfile"><h1 {...heading}>{t('profile')}</h1>
      <Profile studio={studio} vault={vault} guided={guided} connection={connection} preference={preference} seen={tips} note={note} data={data} book={book} display={display} replay={()=>go('intro')} friends={mode=>go('friends',mode)} personal={personal} live={!!expiry}/>

    </section>:page==='collection' ? <section><h1 {...heading}>{t('badgeLabel')}</h1>
      <Collection historyThrough={historyThrough} key={step==='pin'?'first':'browse'} first={step==='pin'} book={book} pin={pin} wear={wear}/>
    </section> : page==='missions' ? <section className="quests">
      <div className="boardTop">
        <h1 {...heading}>{t('missions')}</h1>
        {!personal&&<div className="demoTools">
          {practice!==undefined&&practice<3&&<button onClick={()=>simulate(practice+1)}>{t('demoDay')} +</button>}
          <button className="link" onClick={()=>{pick(undefined);markDay(undefined);follow(undefined);simulate(practice===undefined?0:undefined)}}>{t(practice===undefined?'demoWeek':'demoExit')} ↻</button>
        </div>}
      </div>
      <Weeks openCard={openCard} studio={studio} selectedDay={selectedDay} markDay={markDay} trial={personal?undefined:{state:trial,update:updateTrial}} aim={aim} from={aim?picked?.from:undefined} following={following} follow={follow} choose={(goal,from)=>{
        const value=goal?{week:book.current,goal,from}:undefined
        if(account)account.set('aim',value??null)
        else pick(value)
      }} teamUp={()=>{guide('off');go('friends')}} guided={guided} seen={tips} note={note} book={book} reactions={account?.view.state.reactions??reactions} react={(start,id)=>account?account.set('reaction',{start,id}):save(old=>({...old,[start]:id}))}/>
    </section> : <>
      {studio&&<Ribbon visit={page=>{guide('off');go(page);if(account&&page==='missions'&&studio.pin!=='none'&&book.history.size){replayCard(true);note('weeklyCard')}}} studio={studio}/>}
      <section className="hero portrait">
        <div className="art">{medal}</div>
        <div className="copy">{identity}
          {ready && evidence}
          {ready && <button className="link" onClick={()=>go('intro')}>{t('again')} ↻</button>}
        </div>
      </section>
      <div className="panels dashboard">
        <section className="objective">
          <div className="objectiveHead"><small>{t('weekly')}</small>
            <XP gain value={target?scores[target.target-1]!:book.history.get(book.current)?.xp??0}/></div>
          <h2>{t(target?missionKey(book.current,target.target):'done')}</h2>
          {target?<><b>{t('missionProgress',{done:target.progress,goal:target.target})}</b>
            <div className="segments" aria-hidden="true">{missions.slice(0,target.target).map(m=><span key={m.id} className={m.target===m.progress?'lit':''}/>)}</div></>:<p>{reason}</p>}
          {selectedDay!==undefined&&<p className="plannedDate">◆ {t('planDate',{date:formatted(selectedDay,i18n.language)})}</p>}
          <button onClick={()=>{guide('off');go('missions')}}>{t('goalAction')} →</button>
        </section>
        <section className="levelPanel">
          <div className="objectiveHead"><small>{t('current',{level:data.level})}</small><XP value={data.xp}/></div>
          <h2>{t(data.rank)}</h2>
          <p>{t('until',{xp:n(data.next-data.xp),level:data.level+1})}</p>
          <progress aria-label={t('rank')} value={data.xp-data.floor} max={data.next-data.floor}/>
          <div className="levelLinks"><details><summary>{t('breakdown')}</summary>
            <RankHint data={data}/><p>{t('allocation')}</p>
            {data.credits.map(({value,count},i)=><div className="audit" key={value}>
              <span>{t('creditDay',{day:i+1})} · {n(count)} × {value}</span><b>{n(count*value)} XP</b>
            </div>)}
          </details>
          <Ledger book={book}/></div>
        </section>
        <section className="reward">
          {medals[0] && <div className="mini"><Medal motif={medals[0].motif} tier={medals[0].tier}/><div>
            <small>{t('recentMedal')}</small><b>{t(medals[0].motif)}</b></div></div>}
          {nextAward&&<div className="mini nextPin"><Medal motif={nextAward.motif} tier={nextAward.tier} locked/><div>
            <small>{t('nextUnlock')} · {Math.min(nextAward.goal,nextAward.value)}/{nextAward.goal}</small>
            <b>{t(nextAward.motif)}</b></div></div>}
          <button onClick={()=>{guide('off');go('collection')}}>{t('viewAll')} →</button>
        </section>

      </div>
    </>}

  </>
}
