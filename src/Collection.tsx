import { useRef, useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Medal } from './Medal'
import { formatted, type Award, type Journal } from './journal'

export const metals=['bronze','silver','gold','legendary']
export function Collection({book,pin,wear,first}:{first:boolean,book:Journal,pin:string,wear:(id:string)=>void}) {
  const {t,i18n}=useTranslation()
  const [filter,set]=useState('all')
  const [sort,order]=useState('recent')
  const [selected,select]=useState<string|undefined>(first?'debut':undefined)
  const item=book.awards.find(row=>row.id===selected)
  const [certificate,toggle]=useState(false)
  const ref=useRef<HTMLDialogElement>(null)
  const source=useRef<HTMLButtonElement|null>(null)
  function turnBack(){
    const node=ref.current
    if(!node?.open)return
    node.close()
    if(!document.documentElement.classList.contains('noMotion') && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      source.current?.animate([{transform:'perspective(700px) rotateY(-88deg)'},{transform:'none'}],{duration:280,easing:'ease-out'})
  }
  useEffect(()=>{
    if(first)ref.current?.showModal()
  },[first])
  const hidden=(a:Award)=>a.date===undefined && a.group==='secret'
  const rule=(a:Award)=>hidden(a)?t(['bear','planet','cassette'].includes(a.motif)?a.motif+'Hint':'unknown'):t(a.motif+'Info')
  const title=(a:Award)=>t(hidden(a)?'hide':a.motif)
  const coin=(a:Award)=><Medal motif={hidden(a)?'mystery':a.motif} tier={a.tier} locked={a.date===undefined}/>
  const status=(a:Award)=>a.date!==undefined?formatted(a.date,i18n.language):hidden(a)?'???':Math.min(a.value,a.goal)+' / '+a.goal
  const list=[...book.earned,...book.upcoming,...book.awards.filter(hidden)]
    .filter(a=>filter==='all'||filter===a.group||filter===(a.date===undefined?'locked':'unlocked')||metals[a.tier]===filter)
  if(sort==='near')list.sort((a,b)=>Number(b.date===undefined)-Number(a.date===undefined))
  if(sort==='metal')list.sort((a,b)=>b.tier-a.tier)
  return <>

    <div className="tiers">{metals.map((key,i)=><button key={key} className={'tone'+i} aria-pressed={filter===key} onClick={()=>set(filter===key?'all':key)}>
      <b>{t(key)}</b>
      <strong>{book.earned.filter(a=>a.tier===i).length} / {book.awards.filter(a=>a.tier===i).length}</strong>
    </button>)}</div>
    <div className="strip albumTools">
      <b aria-live="polite">{book.earned.length} / {book.awards.length} · {t('unlocked')}</b>
      <label>{t('filter')}<select value={filter} onChange={e=>set(e.target.value)}>
        {['all','unlocked','locked',...metals,...new Set(book.awards.map(a=>a.group))].map(k=><option key={k} value={k}>{t(k)}{book.awards.some(a=>a.group===k)?` · ${book.earned.filter(a=>a.group===k).length}/${book.awards.filter(a=>a.group===k).length}`:''}</option>)}
      </select></label>
      <label>{t('sort')}<select value={sort} onChange={e=>order(e.target.value)}>
        {['recent','near','metal'].map(k=><option key={k} value={k}>{t(k)}</option>)}
      </select></label>
    </div>
    <progress aria-label={t('collection')} value={book.earned.length} max={book.awards.length}/>
    {!list.length && <p>{t('noResults')} <button onClick={()=>set('all')}>{t('resetAlbum')}</button></p>}
    <div className="shelf album">{list.map(a=><button className={"tone"+a.tier} key={a.id} aria-label={title(a)} aria-description={t(metals[a.tier]!)+' · '+t('flip')} aria-haspopup="dialog"
      onClick={e=>{source.current=e.currentTarget;toggle(false);select(a.id);ref.current?.showModal()}}>
      {coin(a)}<span>{title(a)}</span>
      <small>{t(metals[a.tier]!)}</small>
    </button>)}</div>
    <dialog onClose={()=>{if(first)document.querySelector<HTMLButtonElement>('.coach button')?.focus()}} ref={ref} aria-labelledby="award" className={'reverse tone'+item?.tier+(item?.date!==undefined?' mint':'')}>
      {item && certificate && item.date!==undefined?<div className="certificate">
        <small>ARENA · {t('privateLabel')}</small>
        <h2 id="award">{t('certificate')}</h2>
        {coin(item)}<h3>{title(item)}</h3>
        <p>{t(item.motif+'Info')}</p><b>{status(item)} · {t(metals[item.tier]!)}</b>
        <p>{t('certNote')}</p><button onClick={()=>toggle(false)}>{t('badgeLabel')}</button>
      </div>:item && <>
        <button className="turnBack" onClick={turnBack} aria-label={t('flipBack')}>
        <small>{t(metals[item.tier]!)} · {t(item.group)} ↶</small>
        <span id="award">{title(item)}</span>
        {hidden(item)?<span>{rule(item)}</span>:<>
          <b>{t(item.motif+'Quip')}</b><span>{rule(item)}</span>
          <strong>{Math.min(item.value,item.goal)} / {item.goal}</strong>
          {item.date!==undefined && <span>{t('earnedDate')} · {status(item)}</span>}
          {item.date!==undefined && <span>{t('earnedWeek')} · {[...book.history.keys()].filter(start=>start<=item.date!).length}</span>}
          {item.tier===3 && book.first!==undefined && <span>{t('sinceStart')} · {formatted(book.first,i18n.language)}</span>}
        </>}
        </button>
          {item.date!==undefined && <button aria-pressed={pin===item.id} onClick={()=>wear(pin===item.id?'':item.id)}>{t(pin===item.id?'pinned':'pin')}</button>}
          {item.date!==undefined&&<button onClick={()=>toggle(true)}>{t('certificate')}</button>}
      </>}
        <button className="shut" onClick={turnBack}>{t('close')}</button>
    </dialog>
  </>
}
