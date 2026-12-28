import {useEffect,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Medal} from './Medal'
import {badges,cast,createPractice,finished,play,prompts,type Move,type Objective,type Person,type Practice,type Round,type Setup} from './team'
import {TeamHonours} from './TeamHonours'
import './team.css'

export function useRoundClock(rounds:Round[]){
  const [,set]=useState(Date.now)
  const now=Date.now()
  useEffect(()=>{
    const refresh=()=>set(Date.now())
    const end=Math.min(...rounds.filter(q=>!finished(q,now)).map(q=>q.deadline*1000))
    if(!Number.isFinite(end))return
    const timer=setTimeout(refresh,Math.max(1,end-Date.now()))
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',refresh)}
  },[rounds,now])
  return now
}

type ComposerProps={
  contacts:Person[],team:string[],pick:(ids:string[])=>void,open:boolean,show:(open:boolean)=>void,
  start:(setup:Setup)=>void,practice?:boolean
}
export function Composer({contacts,team,pick,open,show,start,practice}:ComposerProps){
  const {t}=useTranslation()
  const [objective,aim]=useState<Objective>('highFive')
  const [days,length]=useState(7)
  const prompt=prompts[objective]
  return <details className="compose" open={open} onToggle={e=>show(e.currentTarget.open)}>
    <summary>{t(practice?'roundCompose':'roundNew')}</summary>
    <div className="composeTools">
      <label>{t('roundGoal')}<select value={objective} onChange={e=>aim(e.target.value as Objective)}>
        {Object.entries(prompts).map(([id,p])=><option value={id} key={id}>{t(p.name)}</option>)}
      </select></label>
      <label>{t('roundLength')}<select value={days} onChange={e=>length(+e.target.value)}>
        {[1,3,7,14].map(n=><option key={n}>{n}</option>)}
      </select></label>
    </div>
    <fieldset className="squad"><legend>{t('roundChoose')}</legend>
      {contacts.map(p=><label key={p.id}>
        <input type="checkbox" checked={team.includes(p.id)} disabled={team.length>=6&&!team.includes(p.id)}
          onChange={()=>pick(team.includes(p.id)?team.filter(k=>k!==p.id):[...team,p.id])}/>
        <Medal motif={badges[p.badge]!}/>@{p.name}
      </label>)}
    </fieldset>
    <div className="roundReward"><Medal motif={prompt.art}/><div><small>{t('roundPrize')}</small><strong>{t(prompt.prize)}</strong></div></div>
    <details><summary>{t('proof')}</summary><p>{t('roundRules')}</p></details>
    <button disabled={!team.length} onClick={()=>start({objective,days,team})}>{t('roundAction')} · {team.length}</button>
  </details>
}

export function TeamCard({q,now,move,replay}:{q:Round,now:number,move:(move:Move)=>void,replay:boolean}){
  const {t,i18n}=useTranslation()
  const prompt=prompts[q.objective]
  const won=q.total===q.progress, closed=finished(q,now)
  const label=won?'roundWon':q.declined?'roundDeclined':closed?'roundTime':
    q.status==='waiting'?'roundGuest':q.status==='joined'?'roundTurn':'roundWaiting'
  const date=new Date(q.deadline*1000).toLocaleString(i18n.language,{dateStyle:'medium',timeStyle:'short'})
  return <article className={'chain teamCard '+q.objective+(won?' teamWin':'')}>
    <div className="roundFace">
      <div>
        <small aria-live="polite">{t(label)}</small>
        <h2>{t(prompt.name)}</h2>
        <span>{t('roundHost',{name:q.name})}</span>
      </div>
      <Medal motif={prompt.art}/>
    </div>
    <div className="roundMeter">
      <progress aria-label={t(prompt.name)} value={q.progress} max={q.total}/>
      <b>{q.progress} / {q.total}</b>
    </div>
    <div className="roundDates">{!closed&&<b>{t('roundStep',{count:q.total-q.progress})}</b>}
      <span>{t(closed?'roundEnded':'roundEnds',{date})}</span>
    </div>
    {won&&<div className="roundStamp"><b>✦ {t(prompt.prize)}</b><p>{t(prompt.quip)}</p></div>}
    {!closed&&<details><summary>{t('proof')}</summary><p>{t('roundRules')}</p></details>}
    {closed?replay&&<button onClick={()=>move('rematch')}>{t('rematch')}</button>:q.status==='waiting'?<>
      <button onClick={()=>move('join')}>{t('acceptAsk')}</button>
      <button className="link" onClick={()=>move('decline')}>{t('declineAsk')}</button>
    </>:q.status==='joined'?<button onClick={()=>move('done')}>{t(prompt.action)}</button>:<b>✓ {t('roundCredit')}</b>}
  </article>
}

export type Trial={state?:Practice,update:(value:Practice|undefined)=>void}
export function PracticeRoom({trial,exit}:{trial:Trial,exit:()=>void}){
  const {t}=useTranslation()
  const {state,update}=trial
  const [team,pick]=useState<string[]>([])
  const [open,show]=useState(false)
  const [archive,review]=useState(true)
  const now=useRoundClock(state?.rounds??[])
  if(!state)return null
  const pending=state.rounds.filter(q=>!finished(q,now))
  const past=state.rounds.filter(q=>finished(q,now))
  function focusRound(){
    requestAnimationFrame(()=>document.querySelector<HTMLElement>('.practiceRoom .teamCard button')?.focus())
  }
  function move(q:Round,action:Move){
    update(play(state!,q.id,action,Date.now()))
    if(action==='rematch'){show(false);review(false);focusRound()}
    if(action==='done'||action==='decline')review(true)
  }
  const card=(q:Round)=><TeamCard key={q.id} q={q} now={now} replay move={action=>move(q,action)}/>
  return <section className="practiceRoom">
    <div className="practiceTitle">
      <small>✦ {t('practiceTag')}</small>
      <button className="link" onClick={exit}>← {t('practiceExit')}</button>
    </div>
    <p>{t('practiceNote')}</p>
    <TeamHonours rounds={state.rounds}/>
    <Composer practice open={open} show={value=>{show(value);if(value)review(false)}} contacts={cast} team={team} pick={pick} start={setup=>{
      update(createPractice(state,setup,Date.now()));show(false);pick([]);review(false);focusRound()
    }}/>
    {pending.map(card)}
    {!!past.length&&<>
      <button className="link" aria-expanded={archive} onClick={()=>review(!archive)}>{t('roundHistory')} · {past.length} {archive?'−':'+'}</button>
      {archive&&past.map(card)}
    </>}
    <button className="link" onClick={()=>{update(undefined);exit()}}>{t('practiceReset')}</button>
  </section>
}
