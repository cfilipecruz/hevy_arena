import {useMemo,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Medal,type Motif} from './Medal'
import {formatted,stamp,type Journal,type Snapshot} from './journal'
import {ledger} from './Ledger'
import {useRequirement,album,metals,stageKey} from './Collection'

export const personalities:Record<string,Motif>={daylight:'daylight',dawn:'dawn',night:'night',weekend:'calendar',freestyle:'bolt'}
import {eligibleDisplay,ranks} from './showcase'
export {ranks} from './showcase'

export function XP({value,gain=false}:{value:number,gain?:boolean}){
  const {i18n}=useTranslation()
  return <strong className="xp"><span aria-hidden="true">✦ </span>{gain?'+':''}{value.toLocaleString(i18n.language)} XP</strong>
}

// Never persist an account's choices or reconstruct a private training profile on a shared device.
export function useDisplay(book:Journal,level:number,example?:string){
  const key=example?'arena.showcase.'+example:undefined
  const [values,set]=useState<string[]>(()=>{
    if(key)try{
      const data:unknown=JSON.parse(localStorage.getItem(key)??'null')
      if(Array.isArray(data)&&data.length<=4&&data.every(id=>typeof id==='string'))return data
    }catch{ /* Storage is optional. */ }
    return []
  })
  const [alias,rename]=useState(()=>{
    try{return key?localStorage.getItem(key+'.alias')??'':''}catch{return ''}
  })
  function setAlias(value:string){
    rename(value)
    if(key)try{localStorage.setItem(key+'.alias',value)}catch{ /* Memory only. */ }
  }
  const cards=useMemo(()=>album(book),[book])
  // One choice per earned stage. A discovery can have four stages under one award ID.
  const choices=useMemo(()=>cards.flatMap(card=>card.stages.filter(a=>a.date!==undefined).map(award=>({
    key:stageKey(award),root:card.stages[0]!.id,art:card.stages[0]!.motif,award
  }))),[cards])
  // The avatar uses the earned illustration, independently of its featured stage.
  const portraits=useMemo(()=>cards.flatMap(card=>card.current?[card.stages[0]!]:[]),[cards])
  const [avatarId,changeAvatar]=useState(()=>{
    try{return key?localStorage.getItem(key+'.avatar')??'':''}catch{return ''}
  })
  // Recheck on the render that publishes corrected evidence. Clear the stored
  // selections too, so a later unlock cannot silently equip them again.
  const validate=useMemo(()=>eligibleDisplay(book,level,cards),[book,level,cards])
  const safe=validate([values[0]??'',avatarId,...values.slice(1)])
  const pin=key?values[0]??'':safe[0]!
  if(!key){
    if(avatarId!==safe[1])changeAvatar(safe[1]!)
    const next=[pin,...safe.slice(2)]
    if(next.some((value,i)=>value!==(values[i]??'')))set(next)
  }
  const avatar=portraits.find(art=>art.id===avatarId)
  function setAvatar(id:string){
    if(id&&!portraits.some(art=>art.id===id))return
    changeAvatar(id)
    if(key)try{localStorage.setItem(key+'.avatar',id)}catch{ /* Memory only. */ }
  }
  const used=new Set<string>()
  const slots=Array.from({length:3},(_,i)=>{
    const choice=choices.find(c=>c.key===values[i+1])
    if(!choice||used.has(choice.root))return undefined
    used.add(choice.root)
    return choice
  })
  function save(title:string,items:typeof slots){
    const next=[title,...items.map(s=>s?.key??'')]
    set(next)
    if(key)try{localStorage.setItem(key,JSON.stringify(next))}catch{ /* Memory only. */ }
  }
  function place(slot:number,id:string){
    const entry=choices.find(c=>c.key===id)
    if(id&&(!entry||slots.some((s,i)=>i!==slot&&s?.root===entry.root)))return
    const next=slots.slice()
    next[slot]=entry
    save(pin,next)
  }
  function move(slot:number,to:number){
    if(!slots[slot]||to<0||to>=slots.length)return
    const next=slots.slice()
    next[slot]=slots[to]
    next[to]=slots[slot]
    save(pin,next)
  }
  const selection=[pin,avatar?.id??'',...slots.map(item=>item?.key??'')]
  function restore(ids:string[]){
    if(key||ids.length!==5)return
    ids=validate(ids)
    changeAvatar(ids[1]!)
    set([ids[0]!,...ids.slice(2)])
  }
  return {selection,restore,alias,setAlias,portraits,avatar,setAvatar,pin,wear:(id:string)=>save(id,slots),cards,slots,choices,place,move}
}
export type Display=ReturnType<typeof useDisplay>

export function Customize({display,book,data,personal}:{display:Display,book:Journal,data:Snapshot,personal:boolean}){
  const {t}=useTranslation()
  const {pin,slots,wear,place,choices}=display
  const eligible=ranks.filter(([,level])=>level<=data.level)
  const options=book.earned.map(a=><option key={a.id} value={a.id}>{t(a.motif)} · {t(metals[a.tier]!)}</option>)
  return <div className="customize">
    <p>{t(personal?'privatePrefs':'devicePrefs')}</p>
    <label>{t('titleChoice')}<select value={pin} onChange={e=>wear(e.target.value)}>
      <option value="">{t('autoRank')}</option>
      {eligible.map(([rank])=><option key={rank} value={rank}>{t(rank)}</option>)}
      <optgroup label={t('collection')}>{options}</optgroup>
    </select></label>
    {!!choices.length&&slots.map((slot,i)=><label key={i}>{t('spotlight',{count:i+1})}
      <select value={slot?.key??''} onChange={e=>place(i,e.target.value)}>
        <option value="">{t(slot?'removeSpot':'freeSpot')}</option>
        {choices.filter(c=>slot?c.key===slot.key:!slots.some(s=>s?.root===c.root)).map(c=>
          <option key={c.key} value={c.key}>{t(c.award.motif)} &middot; {t(metals[c.award.tier]!)}</option>)}
      </select>
    </label>)}
  </div>
}

export function Showcase({display,onEdit}:{display:Display,onEdit:(index:number)=>void}){
  const {t,i18n}=useTranslation()
  const requirement=useRequirement()
  const {slots,move,place}=display
  return <div className="podium">{slots.map((entry,i)=>{
    const slot=t('spotlight',{count:i+1})
    if(!entry)return <button key={i} className="freeSpot" onClick={()=>onEdit(i)}><strong aria-hidden="true">+</strong>{slot}<br/>{t('freeSpot')}</button>
    const {award,art}=entry
    const name=t(award.motif)
    return <details key={entry.key} className={'tone'+award.tier}>
      <summary>
        <Medal motif={art} tier={award.tier}/><b>{name}</b>
        <small>{t(metals[award.tier]!)}</small>
      </summary>
      <div>{formatted(award.date!,i18n.language)}</div>
      <p>{requirement(award)}</p>
      <button className="link" onClick={()=>onEdit(i)}>{t('replaceSpot')}</button>
      <div className="slotTools">
        {[-1,1].map(delta=>i+delta>=0&&i+delta<slots.length&&<button key={delta}
          aria-label={t('moveSpot',{name,count:i+delta+1})} onClick={()=>move(i,i+delta)}>
          {delta<0?'←':'→'}
        </button>)}
        <button aria-label={t('removeFeature',{name})} onClick={()=>place(i,'')}>{t('removeSpot')}</button>
      </div>
    </details>
  })}</div>
}

export function Activity({book,data}:{book:Journal,data:Snapshot}){
  const {t,i18n}=useTranslation()
  const totals=new Map<number,number>()
  function month(d:number){
    const dt=stamp(d)
    return 12*dt.getUTCFullYear()+dt.getUTCMonth()
  }
  for(const row of data.calendar){
    const k=month(row.day)
    totals.set(k,(totals.get(k)??0)+1)
  }
  const label=(k:number,short=false)=>new Date(Date.UTC(Math.floor(k/12),k%12,1))
    .toLocaleDateString(i18n.language,{month:short?'short':'long',year:short?'2-digit':'numeric',timeZone:'UTC'})
  const recent=Array.from({length:6},(_,i)=>month(data.today)-5+i)
  const max=Math.max(1,...recent.map(k=>totals.get(k)??0))
  const level=ledger(book).find(row=>row.advanced)
  return <>
    <section className="monthly">
      <h2>{t('months')}</h2>
      <small>{t('days')}</small>
      <div className="bars">{recent.map(k=>{
        const count=totals.get(k)??0
        return <div key={k} title={label(k)}><b>{count}</b>
          <i aria-hidden="true" style={{height:74*count/max}}/>
          <span aria-hidden="true">{label(k,true)}</span>
          <span className="sr">{label(k)}</span>
        </div>
      })}</div>
      <details><summary>{t('monthsAll')}</summary>
        {[...totals].reverse().map(([k,count])=><div className="monthRow" key={k}>{label(k)}<b>{count}</b></div>)}
      </details>
    </section>
    <section><h2>{t('milestoneLabel')}</h2>
      <div className="timeline">
        {level&&<div><Medal motif="rocket"/><div><b>{t('rankReached',{level:level.level})}</b>
          <p>{formatted(level.day,i18n.language)} · {level.total.toLocaleString(i18n.language)} XP</p></div></div>}
        {book.first!==undefined&&<div><Medal motif="star" tier={0}/><div><b>{t('dayOne')}</b>
          <p>{formatted(book.first,i18n.language)}</p></div></div>}
      </div>
    </section>
  </>
}
