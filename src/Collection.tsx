import {Receipt} from './Vault'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Medal} from './Medal'
import {formatted,stamp,type Award,type Journal} from './journal'
import './album.css'

export const metals=['bronze','silver','gold','legendary']
const hidden=(a:Award)=>a.date===undefined&&a.group==='secret'
type Display={vault?:boolean,historyThrough?:number,book:Journal,pin:string,wear:(id:string)=>void,first:boolean}

export function album(book:Journal){
  const cards=new Map<string,Award[]>()
  for(const a of book.awards){
    const key=a.family??a.id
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
  const interacted=useRef(false)
  const a=stages.find(s=>s.tier===preview)??base
  const sealed=hidden(a)
  const name=t(sealed?'hide':a.motif)
  const clue=sealed?t(['bear','planet','cassette'].includes(a.motif)?a.motif+'Hint':'unknown'):undefined
  const rarity=t(metals[a.tier]!)
  const rule=(s:Award)=>t(s.motif+'Info',{count:s.goal})+(s.family&&s.tier===3?' '+t('threeYears'):'')
  const unlocked=a.date!==undefined
  const date=(day:number)=>formatted(day,i18n.language)
  function flip(){
    interacted.current=true
    moveFocus.current=true
    turn(!back)
  }
  useLayoutEffect(()=>{
    if(!moveFocus.current)return
    moveFocus.current=false
    ;(back?reverse:front).current?.focus({preventScroll:true})
  },[back])
  useEffect(()=>{
    // Paint the original front before demonstrating the first turn.
    if(!first)return
    let frame=0
    const initial=requestAnimationFrame(()=>{
      frame=requestAnimationFrame(()=>{
        if(interacted.current)return
        moveFocus.current=true
        turn(true)
      })
    })
    return ()=>{cancelAnimationFrame(initial);cancelAnimationFrame(frame)}
  },[first])
  function controls(){
    if(!a.family)return null
    return <div className="stepsIn" role="group" aria-label={t('stages')}>
      {stages.map(s=>{
        const top=current?.id===s.id,won=s.date!==undefined
        const title=t(metals[s.tier]!)+' · '+t(top?'currently':won?'unlocked':'locked')
        return <button key={s.id} className={'tone'+s.tier} aria-label={title} title={title}
          aria-pressed={a.id===s.id} aria-current={top?'step':undefined} onClick={()=>pick(s.tier)}>
          <span aria-hidden="true">{top?'♛':won?'✓':['I','II','III','IV'][s.tier]}</span>
        </button>
      })}
    </div>
  }
  return <article className={'scene tone'+a.tier} onKeyDown={e=>{if(back&&e.key==='Escape')flip()}}>
    <div className={'rotor'+(back?' flipped':'')}>
      <div className="face obverse" inert={back} aria-hidden={back}>
        <button ref={front} className="showBack" aria-label={name} aria-description={rarity+' · '+t(unlocked?'unlocked':'locked')+' · '+t('flip')} onClick={flip}>
          <Medal motif={sealed?'mystery':a.motif} tier={a.tier} locked={!unlocked}/>
          <b>{name}</b>
          <small aria-live="polite">{rarity}<span className="sr">{' · '+t(unlocked?'unlocked':'locked')}</span></small>
          <span className="cardDate">{a.date===undefined?t('cardLocked'):
            <time dateTime={stamp(a.date).toISOString().slice(0,10)} aria-label={t('cardDate',{date:date(a.date)})}>✓ {date(a.date)}</time>}</span>
        </button>
        {controls()}
      </div>
      <div className="face verso" inert={!back} aria-hidden={!back}>
        <div className="cardCopy">
          <button className="showFront" ref={reverse} onClick={flip} aria-label={t('flipBack')+' · '+name}
            aria-description={clue??[rarity,t(a.motif+'Quip'),rule(a),a.date===undefined?a.value+' / '+a.goal:date(a.date)].join(' · ')}>
            <small>{rarity} ↶</small>
            <b>{name}</b>
            {sealed?<span>{clue}</span>:<>
              <em>{t(a.motif+'Quip')}</em>
              <span>{rule(a)}</span>
              {a.date===undefined?<strong>{a.value} / {a.goal}</strong>:<strong><span className="sr">{t('earnedDate')}</span>✓ {date(a.date)}</strong>}
            </>}
          </button>
          {unlocked&&<div className="cardActions">
            <button className="wear" aria-label={t(pin===a.id?'pinned':'pin')} title={t(pin===a.id?'pinned':'pin')} aria-pressed={pin===a.id} onClick={()=>wear(pin===a.id?'':a.id)}>
              <span className="sr">{t(pin===a.id?'pinned':'pin')}</span>{pin===a.id?'★':'☆'}</button>
            <button className="receipt" onClick={()=>certify(a)} aria-label={t('certificate')}>{t('shortReceipt')}</button>
          </div>}
        </div>
        {controls()}
      </div>
    </div>
  </article>
}

export function Collection(props:Display){
  const {t,i18n}=useTranslation()
  const {book,first}=props
  const [filter,set]=useState('all'),[tier,metal]=useState('anyTier'),[sort,order]=useState('recent'),[category,choose]=useState('all')
  const [item,select]=useState<Award>()
  const dialog=useRef<HTMLDialogElement>(null)
  const cards=album(book)
  const near=(c:Card)=>c.next&&!hidden(c.next)?Math.min(1,c.next.value/c.next.goal):-1
  const list=cards.filter(({base,current,stages})=>
    (filter==='all'||filter===(current?'unlocked':'locked')||filter===(base.family?'evolving':'uniqueSet')||
      (filter==='progressing'&&stages.some(a=>a.date===undefined&&a.value>0&&!hidden(a))))&&
    (tier==='anyTier'||stages.some(a=>metals[a.tier]===tier&&(filter==='unlocked'?a.date!==undefined:filter==='locked'?a.date===undefined:true)))&&
    (category==='all'||category===base.group))
  list.sort((a,b)=>{
    if(first&&(a.base.id==='debut'||b.base.id==='debut'))return a.base.id==='debut'?-1:1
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
    <div className="shelf album">{list.map(c=><TradingCard key={c.base.family??c.base.id} {...props} first={first&&c.base.id==='debut'} card={c}
      certify={a=>{select(a);dialog.current?.showModal()}}/>)}</div>
    <dialog ref={dialog} onClose={()=>select(undefined)} aria-labelledby="award" className={'awardPaper tone'+item?.tier}>
      {item&&<div className="certificate">
        <small>ARENA · {t('privateLabel')}</small>
        <h2 id="award">{t('certificate')}</h2>
        <Medal motif={item.motif} tier={item.tier}/><h3>{t(item.motif)}</h3>
        <p>{t(item.motif+'Info',{count:item.goal})}{item.family&&item.tier===3?' '+t('threeYears'):''}</p>
        <b>{formatted(item.date!,i18n.language)} · {t(metals[item.tier]!)}</b>
        <details><summary>{t('proof')}</summary>
          {props.historyThrough!==undefined&&<p>{t(item.date!<=props.historyThrough?'imported':'fresh')}</p>}
          <p>{t('credited')} · {item.atUnlock??item.value} / {item.goal} · v{item.version}</p>
          <p>{t('earnedWeek')} · {[...book.history.keys()].filter(k=>k<=item.date!).length}</p>
          {item.witness!==undefined&&<p>{t('startHour')} · {String(item.witness).padStart(2,'0')}:00–{String(item.witness).padStart(2,'0')}:59</p>}
          {book.first!==undefined&&<p>{t('sinceStart')} · {formatted(book.first,i18n.language)}</p>}
        </details>
        {props.vault?<Receipt key={item.id} id={item.id} earned={item.date!}/>:<p>{t('certNote')}</p>}
      </div>}
      <button onClick={()=>dialog.current?.close()}>{t('close')}</button>
    </dialog>
  </>
}
