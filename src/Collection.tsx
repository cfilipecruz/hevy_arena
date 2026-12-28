import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Medal} from './Medal'
import {illustratedBy,formatted,stamp,type Award,type Journal} from './journal'
import type {Display as ProfileDisplay} from './Player'
import {Vault} from './Vault'
import './album.css'

export const metals=['bronze','silver','gold','legendary']
const hidden=(a:Award)=>a.date===undefined&&a.group==='secret'
const timeAwards=new Set(['rooster','owl','lunch','alarm','hourglass','firefly'])
type Display={awardId?:string,vault?:boolean,historyThrough?:number,book:Journal,display:ProfileDisplay,first:boolean}

// Presentation only. Keep the original witnesses, IDs and unlock dates.
const numerals=['I','II','III','IV']
// One-off discoveries keep their original certificate. Subsequent active
// weeks use the same month, season and year milestones as the rhythm path.
function sustain(original:Award,weeks:number[],repeat=false){
  const later=weeks.filter(day=>original.date!==undefined&&day>original.date)
  return [0,4,12,52].map((goal,tier)=>{
    if(!tier)return {...original,tier}
    const date=later[goal-1]
    return {...original,tier,repeat,goal,value:Math.min(goal,later.length),date}
  })
}
export function album(book:Journal){
  const cards=new Map<string,Award[]>()
  for(const award of book.awards){
    const path=illustratedBy(award)
    const tier=path?.indexOf(award.id)??-1
    const a=tier<0?award:{...award,tier}
    const key=path?.[0]??a.family??a.id
    if(!cards.has(key))cards.set(key,[])
    cards.get(key)!.push(a)
  }
  const weeks=[...book.history.values()].map(w=>w.days[0]!)
  return [...cards.values()].map(entries=>{
    const visits=book.repeatsByMedal.get(entries[0]!.id)
    const stages=entries.length===1
      ?sustain(entries[0]!,visits?[...visits.values()]:weeks,!!visits)
      :entries
    stages.sort((a,b)=>a.tier-b.tier)
    const current=stages.filter(a=>a.date!==undefined).at(-1)
    const next=stages.find(a=>a.date===undefined)
    return {stages,current,next,base:current??stages[0]!}
  })
}
type Card=ReturnType<typeof album>[number]
type Stage=Card['stages'][number]
type Choice=ProfileDisplay['choices'][number]
export const stageKey=(a:Stage)=>'repeat' in a?a.id+'@'+a.tier:a.id

export function useRequirement(){
  const {t}=useTranslation()
  return function requirement(a:Card['stages'][number]){
    if(!('repeat' in a))return t(a.motif+'Info',{count:a.goal})+(a.family&&a.tier===3?' '+t('threeYears'):'')
    const count=a.goal
    if(!a.repeat)return t('sustain',{count})
    return t(a.motif+'Repeat',{count,defaultValue:t('medalRepeat',{count})})
  }
}
const strokes=[
  'M0 -6L-.5 6',
  'M-4 -6L-4.5 6M4 -6L3.5 6',
  'M-8 -6L-8.5 6M0 -6L-.5 6M8 -6L7.5 6',
  'M-10 -6L-10.5 6M-3 -6Q0 3 3 6L9 -6'
]
function TradingCard({card,display,feature,first,certify}:{card:Card,feature:(a:Stage)=>void,certify:(a:Stage)=>void}&Display){
  const {t,i18n}=useTranslation()
  const {stages,current,base}=card
  const [preview,pick]=useState<number>()
  const [back,turn]=useState(false)
  const front=useRef<HTMLButtonElement>(null), reverse=useRef<HTMLButtonElement>(null)
  const moveFocus=useRef(false)

  const requirement=useRequirement()
  const a=stages[preview??base.tier]??base
  const original=stages[0]!
  const sealed=hidden(original)
  const future=a.date===undefined&&a.tier>0
  const concealArt=sealed||future
  const name=t(sealed?'hide':future?original.motif:a.motif)
  const rarity=t(metals[a.tier]!)
  const unlocked=a.date!==undefined
  const featured=display.slots.some(slot=>slot?.key===stageKey(a))
  const description=sealed?t('unknown'):requirement(a)
  const progress=a.date!==undefined?formatted(a.date,i18n.language):Math.min(a.value,a.goal)+' / '+a.goal
  function flip(){
    moveFocus.current=true
    turn(!back)
  }
  useLayoutEffect(()=>{
    if(!moveFocus.current)return
    moveFocus.current=false
    ;(back?reverse:front).current?.focus({preventScroll:true})
  },[back])
  useEffect(()=>{
    if(first){
      front.current?.focus()
    }
  },[first])
  function controls(){
    return <div className="stepsIn" role="group" aria-label={t('stages')}>
      {stages.map(s=>{
        const top=current?.tier===s.tier,won=s.date!==undefined
        const title=t(metals[s.tier]!)+' · '+t(top?'currently':won?'unlocked':'locked')
        return <button key={s.tier} className={'tone'+s.tier+(won?' won':'')} aria-label={numerals[s.tier]+' · '+title} title={title}
          aria-pressed={a.tier===s.tier} aria-current={top?'step':undefined} onClick={()=>pick(s.tier)}>
          <span aria-hidden="true"><svg viewBox="-16 -10 32 20">
            <title>{numerals[s.tier]}</title>
            <path d={strokes[s.tier]}/>
          </svg></span>
        </button>
      })}
    </div>
  }
  return <article className={'scene tone'+a.tier+(unlocked?'':' unearned')} onKeyDown={e=>{if(back&&e.key==='Escape')flip()}}>
    <div className={'rotor'+(back?' flipped':'')}>
      <div className="face obverse" onClick={e=>{if(e.target===e.currentTarget)flip()}} inert={back} aria-hidden={back}>
        <button ref={front} className="showBack" aria-label={name} aria-description={rarity+' · '+t(unlocked?'unlocked':'locked')+' · '+t('flip')} onClick={flip}>
          <Medal motif={concealArt?'mystery':original.motif} tier={concealArt?0:a.tier} locked={!unlocked}/>
          <b>{name}</b>
          <small aria-live="polite">{rarity}<span className="sr">{' · '+t(unlocked?'unlocked':'locked')}</span></small>
          <span className="cardDate">{a.date===undefined?t('cardLocked'):
            <time dateTime={stamp(a.date).toISOString().slice(0,10)} aria-label={t('cardDate',{date:progress})}>✓ {progress}</time>}</span>
        </button>
        {controls()}
      </div>
      <div className="face verso" onClick={e=>{if(e.target===e.currentTarget)flip()}} inert={!back} aria-hidden={!back}>
        <div className="cardBody" role="group" aria-label={name} onClick={e=>{if(e.target===e.currentTarget)flip()}}>
          <button className="showFront" ref={reverse} onClick={flip} aria-description={sealed?description:[t(a.motif+'Quip'),description,progress].join(' ')} aria-label={t('flipBack')+' · '+name}>
            {sealed&&<Medal motif="mystery" tier={0} locked/>}
            <small>{rarity} ↶</small>
            <b>{name}</b>
            {sealed?<span>{t('unknown')}</span>:<>
              <em>{t(a.motif+'Quip')}</em>
              <span className="unlockRule">{description}</span>
              <strong><span className="sr">{unlocked&&t('earnedDate')}</span>{progress}</strong>
            </>}
          </button>
          {!sealed&&<div className="cardActions">
            {unlocked&&<button type="button" className="wear" aria-pressed={featured} aria-disabled={featured}
              aria-label={t(featured?'pinned':'pin')}
              onClick={()=>feature(a)}>
              <span aria-hidden="true">{featured?'★':'☆'}</span>
              <span className="wideAction">{t(featured?'pinned':'pin')}</span>
              <span className="shortAction">{t(featured?'featuredShort':'pinShort')}</span>
            </button>}
            <button type="button" className="receipt" onClick={()=>certify(a)}>
              <span aria-hidden="true">&#9432;</span>{t('medalDetails')}
            </button>
          </div>}
        </div>
        {controls()}
      </div>
    </div>
  </article>
}

function AchievementProgress({award}:{award:Stage}){
  const {t}=useTranslation()
  const done=award.date!==undefined
  const value=done?award.goal:Math.min(award.value,award.goal)
  return <div className="awardProgress">
    <span>{t(done?'goalComplete':'goalProgress',{done:value,total:award.goal})}</span>
    <progress aria-label={t('progressAward')} max={award.goal} value={value}/>
  </div>
}

function StageHistory({card,stage}:{card:Card,stage:Stage}){
  const {t,i18n}=useTranslation()
  return <ol className="stageTrail" aria-label={t('stages')}>
    {card.stages.map(s=><li key={s.tier} className={'tone'+s.tier}
      aria-current={s.tier===stage.tier?'step':undefined} data-earned={s.date!==undefined}>
      <span>{numerals[s.tier]}</span>
      <b>{t(metals[s.tier]!)}</b>
      <small>{s.date===undefined?t('cardLocked'):formatted(s.date,i18n.language)}</small>
    </li>)}
  </ol>
}

function FeaturedMedal({entry}:{entry:Choice}){
  const {t}=useTranslation()
  return <span className={'featureChoice tone'+entry.award.tier}>
    <Medal motif={entry.art} tier={entry.award.tier}/>
    <span><b>{t(entry.award.motif)}</b><small>{t(metals[entry.award.tier]!)}</small></span>
  </span>
}

function Replacement({candidate,display,dismiss}:{candidate:Choice,display:ProfileDisplay,dismiss:()=>void}){
  const {t}=useTranslation()
  const dialog=useRef<HTMLDialogElement>(null)
  const [slot,pick]=useState<number>()
  const match=display.slots.findIndex(s=>s?.root===candidate.root)
  useLayoutEffect(()=>{dialog.current?.showModal()},[])
  return <dialog ref={dialog} className="swapMedal" aria-labelledby="swapTitle" onClose={dismiss}>
    <button autoFocus aria-label={t('close')} onClick={()=>dialog.current?.close()}>&times;</button>
    <h2 id="swapTitle">{t('changeShowcase')}</h2>
    <FeaturedMedal entry={candidate}/>
    <fieldset>
      <legend>{t(match<0?'replaceWhich':'replaceTier')}</legend>
      {display.slots.map((entry,i)=>entry&&<label key={entry.key}>
        <input type="radio" name="replace" value={i} disabled={match>=0&&i!==match} checked={slot===i} onChange={()=>pick(i)}/>
        <FeaturedMedal entry={entry}/>
      </label>)}
    </fieldset>
    <div>
      <button onClick={()=>dialog.current?.close()}>{t('backOut')}</button>
      <button disabled={slot===undefined} onClick={()=>{
        if(slot!==undefined)display.place(slot,candidate.key)
        dialog.current?.close()
      }}>{t('confirmSpot')}</button>
    </div>
  </dialog>
}

function MotionNotice(){
  const {t}=useTranslation()

  return <details className="motionCheck" open={new URLSearchParams(location.search).has('motion')}>
    <summary>{t('motionCheck')}</summary>
    <p>{t('motionBrowser')} <b className="systemMotion">{t('motionReduced')}</b><b className="systemNormal">{t('motionNormal')}</b></p>
    <p>{t('motionArena')} <b className="profileMotion">{t('motionReduced')}</b><b className="profileNormal">{t('motionNormal')}</b></p>
    <p>{t('motionRule')}</p>
  </details>
}

export function Collection(props:Display){
  const {t,i18n}=useTranslation()
  const {book,first,historyThrough}=props
  const [filter,set]=useState('all'),[tier,metal]=useState('anyTier'),[sort,order]=useState('recent'),[category,choose]=useState('all')
  const [item,select]=useState<Stage|undefined>(()=>props.awardId?props.display.cards.flatMap(card=>card.stages).find(stage=>stage.id===props.awardId):undefined)
  const [candidate,propose]=useState<Choice>()
  const dialog=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    if(item)dialog.current?.showModal()
  },[item])
  const {cards,slots,place,choices}=props.display
  function feature(a:Stage){
    const choice=choices.find(entry=>entry.key===stageKey(a))
    if(!choice)return
    const same=slots.findIndex(s=>s?.root===choice.root)
    const free=slots.indexOf(undefined)
    if(same>=0&&slots[same]?.key===choice.key)return
    if(same<0&&free>=0)place(free,choice.key)
    else propose(choice)
  }
  const requirement=useRequirement()
  const selected=cards.find(c=>c.stages.some(a=>a.id===item?.id))
  const evidence=book.awards.find(award=>award.id===item?.id)
  const origin=selected?.stages[0]
  const earned=item?.date!==undefined
  const discovery=item&&'repeat' in item
  const timed=evidence&&timeAwards.has(evidence.id)
  const near=(c:Card)=>c.next&&!hidden(c.next)?Math.min(1,c.next.value/c.next.goal):-1
  const list=cards.filter(({base,current,stages})=>
    (filter==='all'||filter===(current?'unlocked':'locked')||
      (filter==='progressing'&&stages.some(a=>a.date===undefined&&a.value>0&&!hidden(a))))&&
    (tier==='anyTier'||stages.some(a=>metals[a.tier]===tier&&(filter==='unlocked'?a.date!==undefined:filter==='locked'?a.date===undefined:true)))&&
    (category==='all'||stages.some(a=>a.group===category)))
  list.sort((a,b)=>{
    if(first&&(a.stages[0]!.id==='debut'||b.stages[0]!.id==='debut'))return a.stages[0]!.id==='debut'?-1:1
    if(sort==='near')return near(b)-near(a)
    if(sort==='metal')return b.base.tier-a.base.tier
    return (b.base.date??-1)-(a.base.date??-1)
  })
  const selectBox=(label:string,value:string,setter:(v:string)=>void,keys:string[])=><label>{t(label)}
    <select value={value} onChange={e=>setter(e.target.value)}>{keys.map(k=><option key={k} value={k}>{t(k)}</option>)}</select></label>
  return <>
    {import.meta.env.DEV&&<MotionNotice/>}
    <div className="albumMenu">
      <b aria-live="polite">{t('albumTotals',{
        discovered:cards.filter(c=>c.current).length,total:cards.length,
        completed:cards.filter(c=>c.stages.every(a=>a.date!==undefined)).length,
        earned:cards.reduce((sum,c)=>sum+c.stages.filter(a=>a.date!==undefined).length,0),
        stages:cards.reduce((sum,c)=>sum+c.stages.length,0)
      })}</b>
      <details>
        <summary>{t('moreFilter')}{list.length!==cards.length?' · '+list.length:''}</summary>
        <div className="refine">
          {selectBox('filter',filter,set,['all','unlocked','locked','progressing'])}
          {selectBox('setsLabel',category,choose,['all',...new Set(cards.map(c=>c.base.group))])}
          {selectBox('metal',tier,metal,['anyTier',...metals])}
          {selectBox('sort',sort,order,['recent','near','metal'])}
        </div>
        <div className="filterHelp"><button className="link" onClick={()=>{set('all');metal('anyTier');choose('all');order('recent')}}>{t('resetAlbum')}</button>
        <details><summary>{t('cardDetails')}</summary><p>{t('cardHelp')} {t('dateOption')} {t('timeRule')}</p></details></div>
      </details>
    </div>
    {!list.length&&<p role="status">{t('noResults')}</p>}
    <div className="shelf album">{list.map(c=><TradingCard key={c.stages[0]!.id} {...props} first={first&&c.stages[0]!.id==='debut'} card={c}
      feature={feature} certify={select}/>)}</div>
    {candidate&&<Replacement candidate={candidate} display={props.display} dismiss={()=>propose(undefined)}/>}
    <dialog ref={dialog} aria-labelledby="award" className={'medalSheet tone'+item?.tier} onClose={()=>select(undefined)}>
      {item&&<>
        <div className="awardTop">
          <span>{t('medalDetails')}</span>
          <button autoFocus aria-label={t('close')} onClick={()=>dialog.current?.close()}>&times;</button>
        </div>
        <div className="awardBody">
          <Medal motif={origin?.motif??item.motif} tier={earned?item.tier:0} locked={!earned}/>
          <small>{t(metals[item.tier]!)}</small>
          <h2 id="award">{t(earned?item.motif:origin?.motif??item.motif)}</h2>
          <b>{earned?t('earnedDate')+' '+formatted(item.date!,i18n.language):t('cardLocked')}</b>
          <p>{requirement(item)}</p>
          {discovery&&origin?.date!==undefined&&<p>{t('fromUnlock',{date:formatted(origin.date,i18n.language)})}</p>}
          <AchievementProgress award={item}/>
          {selected&&<StageHistory card={selected} stage={item}/>}
          {earned&&evidence&&<details>
            <summary>{t('awardHistory')}</summary>
            {historyThrough!==undefined&&<p>{t(item.date!<=historyThrough?'imported':'fresh')}</p>}
            {timed&&!discovery&&evidence.witness!==undefined&&<p>{t('startHour')} &middot; {String(evidence.witness).padStart(2,'0')}:00&ndash;{String(evidence.witness).padStart(2,'0')}:59</p>}
            <p>{t('ruleVersion',{version:evidence.version})}</p>
            <p>{t('initialEvidence',{value:evidence.atUnlock??evidence.value,goal:evidence.goal})}</p>
          </details>}
          {props.vault&&earned&&!discovery&&evidence?.date!==undefined&&<Vault awardId={evidence.id}/>}
        </div>
      </>}
    </dialog>
  </>
}
