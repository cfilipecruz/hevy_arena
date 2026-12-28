import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Medal} from './Medal'
import {illustratedBy,formatted,stamp,type Award,type Journal} from './journal'
import './album.css'

export const metals=['bronze','silver','gold','legendary']
const hidden=(a:Award)=>a.date===undefined&&a.group==='secret'
type Display={vault?:boolean,historyThrough?:number,book:Journal,pin:string,wear:(id:string)=>void,first:boolean}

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
function useRequirement(){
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
function TradingCard({card,pin,wear,first,certify}:{card:Card,certify:(a:Award)=>void}&Display){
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
              <span>{description}</span>
              <strong><span className="sr">{unlocked&&t('earnedDate')}</span>{progress}</strong>
            </>}
          </button>
          {unlocked&&<div className="cardActions">
            <button className="wear" aria-pressed={pin===a.id} onClick={()=>wear(pin===a.id?'':a.id)}><span aria-hidden="true">&#9734;</span>{t(pin===a.id?'pinned':'pin')}</button>
            <button className="receipt" onClick={()=>certify(a)}><span aria-hidden="true">&#9432;</span>{t('medalDetails')}</button>
          </div>}
        </div>
        {controls()}
      </div>
    </div>
  </article>
}

function MotionNotice(){
  const {t}=useTranslation()
  const localPreview=['localhost','127.0.0.1','[::1]'].includes(location.hostname)||location.protocol==='file:'
  if(!localPreview)return <p className="motionNotice"><span className="profileMotion">{t('medalMotion')}</span>{' '}<span className="systemMotion">{t('browserMotion')}</span></p>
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
  const [item,select]=useState<Award>()
  const dialog=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    if(item)dialog.current?.showModal()
  },[item])
  const cards=useMemo(()=>album(book),[book])
  const requirement=useRequirement()
  const selected=cards.find(c=>c.stages.some(a=>a.id===item?.id))
  const evidence=book.awards.find(award=>award.id===item?.id)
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
    <MotionNotice/>
    <div className="albumMenu">
      <b aria-live="polite">{cards.filter(c=>c.current).length} / {cards.length} · {t('unlocked')}</b>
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
      certify={select}/>)}</div>
    <dialog ref={dialog} aria-labelledby="award" className={'medalSheet tone'+item?.tier} onClose={()=>select(undefined)}>
      {item&&<>
        <div className="awardTop">
          <span>{t('medalDetails')}</span>
          <button autoFocus aria-label={t('close')} onClick={()=>dialog.current?.close()}>&times;</button>
        </div>
        <div className="awardBody">
          <Medal motif={selected?.stages[0]?.motif??item.motif} tier={item.tier}/>
          <small>{t(metals[item.tier]!)}</small>
          <h2 id="award">{t(item.motif)}</h2>
          <b>{t('earnedDate')} {formatted(item.date!,i18n.language)}</b>
          <p>{requirement(item)}</p>
          <details>
            <summary>{t('awardHistory')}</summary>
            {historyThrough!==undefined&&<p>{t(item.date!<=historyThrough?'imported':'fresh')}</p>}
            {evidence?.witness!==undefined&&<p>{t('startHour')} &middot; {String(evidence.witness).padStart(2,'0')}:00</p>}
            {evidence&&<p>{t(metals[evidence.tier]!)} &middot; v{evidence.version} &middot; {evidence.atUnlock??evidence.value} / {evidence.goal}</p>}
            {selected?.stages.map(stage=>
              stage.date!==undefined&&<p key={stage.tier}>{numerals[stage.tier]} &middot; {t(metals[stage.tier]!)} &middot; {formatted(stage.date,i18n.language)}</p>)}
          </details>
          <p>{t(props.vault?'privateRoute':'certNote')}</p>
        </div>
      </>}
    </dialog>
  </>
}
