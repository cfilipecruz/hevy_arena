import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Medal} from './Medal'
import {formatted,stamp,type Award,type Journal} from './journal'
import './album.css'

export const metals=['bronze','silver','gold','legendary']
const hidden=(a:Award)=>a.date===undefined&&a.group==='secret'
type Display={historyThrough?:number,book:Journal,pin:string,wear:(id:string)=>void,first:boolean}

// Presentation only. Keep the original witnesses, IDs and unlock dates.
const paths=[
  ['debut','double','ten','century'],
  ['month','season','year','keeper']
]
const illustratedBy=(award:Award)=>paths.find(path=>path.includes(award.id))
const mysteries=['museum','nap','round','rerun']
export function album(book:Journal){
  const cards=new Map<string,Award[]>()
  for(const award of book.awards){
    if(hidden(award)&&!mysteries.includes(award.id))continue
    const path=illustratedBy(award)
    const tier=path?.indexOf(award.id)??-1
    const a=tier<0?award:{...award,tier}
    const key=path?.[0]??a.family??a.id
    if(!cards.has(key))cards.set(key,[])
    cards.get(key)!.push(a)
  }
  return [...cards.values()].map(stages=>{
    const current=stages.filter(a=>a.date!==undefined).at(-1)
    const next=stages.find(a=>a.date===undefined)
    return {stages,current,next,base:current??stages[0]!}
  })
}
type Card=ReturnType<typeof album>[number]
function TradingCard({card,pin,wear,first,certify}:{card:Card,certify:(a:Award)=>void}&Display){
  const {t,i18n}=useTranslation()
  const {stages,current,base}=card
  const [preview,pick]=useState<number>()
  const [back,turn]=useState(false)
  const front=useRef<HTMLButtonElement>(null), reverse=useRef<HTMLButtonElement>(null)
  const moveFocus=useRef(false)

  const a=stages.find(s=>s.tier===preview)??base
  const evolving=stages.length===4
  const sealed=hidden(a)
  const name=t(sealed?'hide':a.motif)
  const rarity=t(metals[a.tier]!)
  const rule=(s:Award)=>t(s.motif+'Info',{count:s.goal})+(s.family&&s.tier===3?' '+t('threeYears'):'')
  const unlocked=a.date!==undefined
  const date=(day:number)=>formatted(day,i18n.language)
  function flip(){
    moveFocus.current=true
    turn(!back)
  }
  useLayoutEffect(()=>{
    if(!moveFocus.current)return
    moveFocus.current=false
    ;(back?reverse:front).current?.focus({preventScroll:true})
  },[back])
  useEffect(()=>{if(first)front.current?.focus()},[first])
  function controls(){
    if(!evolving)return null
    return <div className="stepsIn" role="group" aria-label={t('stages')}>
      {stages.map(s=>{
        const top=current?.id===s.id,won=s.date!==undefined
        const title=t(metals[s.tier]!)+' · '+t(top?'currently':won?'unlocked':'locked')
        return <button key={s.id} className={'tone'+s.tier+(won?' won':'')} aria-label={(s.tier+1)+' · '+title} title={title}
          aria-pressed={a.id===s.id} aria-current={top?'step':undefined} onClick={()=>pick(s.tier)}>
          <span aria-hidden="true">{s.tier+1}</span>
        </button>
      })}
    </div>
  }
  return <article className={'scene tone'+a.tier} onKeyDown={e=>{if(back&&e.key==='Escape')flip()}}>
    <div className={'rotor'+(back?' flipped':'')}>
      <div className="face obverse" inert={back} aria-hidden={back}>
        <button ref={front} className="showBack" aria-label={name} aria-description={rarity+' · '+t(unlocked?'unlocked':'locked')+' · '+t('flip')} onClick={flip}>
          <Medal motif={sealed?'mystery':stages[0]!.motif} tier={a.tier} locked={!unlocked}/>
          <b>{name}</b>
          <small aria-live="polite">{rarity}<span className="sr">{' · '+t(unlocked?'unlocked':'locked')}</span></small>
          <span className="cardDate">{a.date===undefined?t('cardLocked'):
            <time dateTime={stamp(a.date).toISOString().slice(0,10)} aria-label={t('cardDate',{date:date(a.date)})}>✓ {date(a.date)}</time>}</span>
        </button>
        {controls()}
      </div>
      <div className="face verso" inert={!back} aria-hidden={!back}>
        <div className="cardScroll" role="group" aria-label={name} onClick={e=>{if(e.target===e.currentTarget)flip()}}>
          <button className="showFront" ref={reverse} onClick={flip} aria-label={t('flipBack')+' · '+name}>
            {sealed&&<span className="seal" aria-hidden="true">?</span>}
            <small>{rarity} ↶</small>
            <b>{name}</b>
            {sealed?<span>{t(['bear','planet','cassette'].includes(a.motif)?a.motif+'Hint':'unknown')}</span>:<>
              <em>{t(a.motif+'Quip')}</em>
              <span>{rule(a)}</span>
              <strong>{a.date===undefined?a.value+' / '+a.goal:t('earnedDate')+' · '+date(a.date)}</strong>
            </>}
          </button>
          {unlocked&&<>
            <button className="wear" aria-pressed={pin===a.id} onClick={()=>wear(pin===a.id?'':a.id)}>{t(pin===a.id?'pinned':'pin')}</button>
            <button className="receipt" onClick={()=>certify(a)}>{t('certificate')}</button>
          </>}
        </div>
        {controls()}
      </div>
    </div>
  </article>
}

export function Collection(props:Display){
  const {t,i18n}=useTranslation()
  const {book,first,historyThrough}=props
  const [filter,set]=useState('all'),[tier,metal]=useState('anyTier'),[sort,order]=useState('recent'),[category,choose]=useState('all')
  const [item,select]=useState<Award>()
  const dialog=useRef<HTMLDialogElement>(null)
  const cards=album(book)
  const near=(c:Card)=>c.next&&!hidden(c.next)?Math.min(1,c.next.value/c.next.goal):-1
  const list=cards.filter(({base,current,stages})=>
    (filter==='all'||filter===(current?'unlocked':'locked')||filter===(stages.length===4?'evolving':'uniqueSet')||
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
    <div className="albumMenu">
      <b aria-live="polite">{cards.filter(c=>c.current).length} / {cards.length} · {t('unlocked')}</b>
      <details>
        <summary>{t('moreFilter')}{list.length!==cards.length?' · '+list.length:''}</summary>
        <div className="refine">
          {selectBox('filter',filter,set,['all','unlocked','locked','progressing','evolving','uniqueSet'])}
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
      certify={a=>{select(a);dialog.current?.showModal()}}/>)}</div>
    <dialog ref={dialog} aria-labelledby="award" className={'tone'+item?.tier}>
      {item&&<div className="certificate">
        <small>ARENA · {t('privateLabel')}</small>
        <h2 id="award">{t('certificate')}</h2>
        <Medal motif={book.awards.find(a=>a.id===illustratedBy(item)?.[0])?.motif??item.motif} tier={item.tier}/><h3>{t(item.motif)}</h3>
        <p>{t(item.motif+'Info',{count:item.goal})}{item.family&&item.tier===3?' '+t('threeYears'):''}</p>
        <b>{formatted(item.date!,i18n.language)} · {t(metals[item.tier]!)}</b>
        {historyThrough!==undefined&&<p>{t(item.date!<=historyThrough?'imported':'fresh')}</p>}
        {item.witness!==undefined&&<p>{t('startHour')} · {String(item.witness).padStart(2,'0')}:00</p>}
        <p>{t('certNote')}</p>
      </div>}
      <button onClick={()=>dialog.current?.close()}>{t('close')}</button>
    </dialog>
  </>
}
