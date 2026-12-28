import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Medal,type Motif} from './Medal'
import {formatted,stamp,type Journal,type Snapshot} from './journal'
import {ledger} from './Ledger'
import {metals} from './Collection'

export const personalities:Record<string,Motif>={daylight:'daylight',dawn:'dawn',night:'night',weekend:'calendar',freestyle:'bolt'}
export const ranks=[['rookie',1],['regular',4],['veteran',8],['icon',13]] as const

export function XP({value,gain=false}:{value:number,gain?:boolean}){
  const {i18n}=useTranslation()
  return <strong className="xp"><span aria-hidden="true">✦ </span>{gain?'+':''}{value.toLocaleString(i18n.language)} XP</strong>
}

// Never persist an account's choices or reconstruct a private training profile on a shared device.
import type {AccountControls} from './account'
export function useDisplay(example?:string,account?:AccountControls){
  const key=example?'arena.showcase.'+example:undefined
  const [local,set]=useState<string[]>(()=>{
    if(key)try{
      const data:unknown=JSON.parse(localStorage.getItem(key)??'null')
      if(Array.isArray(data)&&data.length<=4&&data.every(id=>typeof id==='string'))return data
    }catch{ /* Storage is optional. */ }
    return []
  })
  const values=account?.view.state.showcase??local
  function update(slot:number,id:string){
    if(account)return account.set('slot',{index:slot,id})
    const next=Array.from({length:4},(_,i)=>i===slot?id:values[i]??'')
    if(id&&slot>0)for(let i=1;i<4;i++)if(i!==slot&&next[i]===id)next[i]=''
    set(next)
    if(key)try{localStorage.setItem(key,JSON.stringify(next))}catch{ /* Memory only. */ }
  }
  return {saved:!!account,pin:values[0]??'',wear:(id:string)=>update(0,id),slots:values.slice(1),update}
}
export type Display=ReturnType<typeof useDisplay>

export function Customize({display,book,data,personal}:{display:Display,book:Journal,data:Snapshot,personal:boolean}){
  const {t}=useTranslation()
  const {pin,slots,update}=display
  const eligible=ranks.filter(([,level])=>level<=data.level)
  const options=book.earned.map(a=><option key={a.id} value={a.id}>{t(a.motif)} · {t(metals[a.tier]!)}</option>)
  return <div className="customize">
    <p>{t(display.saved?'accountSaved':personal?'privatePrefs':'devicePrefs')}</p>
    <label>{t('titleChoice')}<select value={pin} onChange={e=>update(0,e.target.value)}>
      <option value="">{t('autoRank')}</option>
      {eligible.map(([rank])=><option key={rank} value={rank}>{t(rank)}</option>)}
      <optgroup label={t('collection')}>{options}</optgroup>
    </select></label>
    {!!options.length&&[1,2,3].map(i=><label key={i}>{t('spotlight',{count:i})}
      <select value={slots[i-1]??''} onChange={e=>update(i,e.target.value)}>
        <option value="">{t('automatic')}</option>{options}
      </select>
    </label>)}
  </div>
}

export function Showcase({book,display}:{book:Journal,display:Display}){
  const {t,i18n}=useTranslation()
  const fixed=Array.from({length:3},(_,i)=>book.earned.find(a=>a.id===display.slots[i]))
  const recent=book.collected.filter(a=>!fixed.includes(a))
  return <div className="podium">{fixed.map((item,i)=>{
    const award=item??recent.shift()
    return award&&<details key={award.id} className={'tone'+award.tier}>
      <summary><Medal motif={award.motif} tier={award.tier}/><b>{t(award.motif)}</b></summary>
      <small>{t(metals[award.tier]!)}</small>
      <div>{formatted(award.date!,i18n.language)}</div>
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
    .toLocaleDateString(i18n.language,{month:short?'short':'long',year:short?undefined:'numeric',timeZone:'UTC'})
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
          <i style={{height:Math.max(3,74*count/max)}}/>
          <span aria-hidden="true">{label(k,true).replace('.','').slice(0,3)}</span>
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
