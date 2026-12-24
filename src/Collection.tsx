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
    <p>{t('tierGuide')}</p>
    <div className="tiers">{metals.map((key,i)=><button key={key} className={'tone'+i} aria-pressed={filter===key} onClick={()=>set(filter===key?'all':key)}>
      <b>{t(key)}</b><span>{t(key+'Line')}</span>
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
    <div className="shelf album">{list.map(a=><button className={"tone"+a.tier} key={a.id} aria-label={title(a)} aria-description={status(a)+' '+rule(a)}
      onClick={()=>{toggle(false);select(a.id);ref.current?.showModal()}}>
      {coin(a)}<span>{title(a)}</span>
      <span className="rule">{rule(a)}</span>
      <small>{a.date===undefined?t('locked')+' · '+t(metals[a.tier]!):t(metals[a.tier]!)} · {status(a)}</small>
    </button>)}</div>
    <dialog onClose={()=>{if(first)document.querySelector<HTMLButtonElement>('.coach button')?.focus()}} ref={ref} aria-labelledby="award" className={'tone'+item?.tier+(item?.date!==undefined?' mint':'')}>
      {item && certificate && item.date!==undefined?<div className="certificate">
        <small>ARENA · {t('privateLabel')}</small>
        <h2 id="award">{t('certificate')}</h2>
        {coin(item)}<h3>{title(item)}</h3>
        <p>{t(item.motif+'Info')}</p><b>{status(item)} · {t(metals[item.tier]!)}</b>
        <p>{t('certNote')}</p><button onClick={()=>toggle(false)}>{t('badgeLabel')}</button>
      </div>:item && <>
        <small>{t(item.group)} / {t(metals[item.tier]!)}</small>{coin(item)}
        <h2 id="award">{title(item)}</h2>
        {hidden(item)?<p>{rule(item)}</p>:<>
          <b>{t(item.motif+'Quip')}</b><p>{t(item.motif+'Info')}</p>
          <p>{Math.min(item.value,item.goal)} / {item.goal}{item.date!==undefined?' · '+t('earnedDate')+' '+status(item):''}</p>
          {item.date!==undefined && <button aria-pressed={pin===item.id} onClick={()=>wear(pin===item.id?'':item.id)}>{t(pin===item.id?'pinned':'pin')}</button>}
          {item.date!==undefined&&<button onClick={()=>toggle(true)}>{t('certificate')}</button>}
        </>}
      </>}
        <button onClick={()=>ref.current?.close()}>{t('close')}</button>
    </dialog>
  </>
}
