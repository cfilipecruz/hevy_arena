import {Vault} from './Vault'
import { Seasons } from './Events'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatted, monday, stamp, type Snapshot, type Journal } from './journal'
import { Medal } from './Medal'
import { threshold } from './lab/progression'

const ranks = [['rookie',1],['regular',4],['veteran',8],['icon',13]] as const

export function RankHint({data}:{data:Snapshot}) {
  const {t,i18n}=useTranslation()
  const next=ranks.find(([,level])=>level>data.level)
  return <p>{next?t('rankNext')+' · '+t(next[0])+' · '+threshold(next[1]).toLocaleString(i18n.language)+' XP':t('topRank')}</p>
}

function most(values:number[]) {
  const counts=new Map<number,number>()
  for(const key of values)counts.set(key,(counts.get(key)??0)+1)
  return [...counts].sort((a,b)=>b[1]-a[1])[0]
}

export function Story({data}:{data:Snapshot}) {
  const {t,i18n}=useTranslation()
  const rows=data.calendar
  const hour=most(rows.map(row=>row.hour))
  const day=most(rows.map(row=>row.day-monday(row.day)))
  const changes=rows.filter((row,i)=>row.identity!=='forming' && rows[i-1]?.identity!==row.identity && rows[i+1]?.identity===row.identity)
  return <>
    {data.days>=4 && <p>{t(data.personality+'About')}</p>}
    {hour && <div className="audit">{t('often')}<b>{String(hour[0]).padStart(2,'0')}:00 · {hour[1]}/{data.days}</b></div>}
    {day && <div className="audit">{t('oftenDay')}<b>{stamp(4+day[0]).toLocaleDateString(i18n.language,{weekday:'long',timeZone:'UTC'})} · {day[1]}/{data.days}</b></div>}
    <details><summary>{t('evolve')}</summary><p>{t('provisional')}</p>
      {!changes.length && <p>{t('earlyStory')}</p>}
      {changes.reverse().map(row=><div key={row.day} className="audit">{formatted(row.day,i18n.language)}<b>{t(row.identity)}</b></div>)}
    </details>
    <details><summary>{t('otherTraits')}</summary>
      {['dawn','night','weekend','daylight','freestyle'].filter(k=>k!==data.personality).map(k=><p key={k}><b>{t(k)}</b> · {t(k+'About')}</p>)}
    </details>
  </>
}

export function preferences(){
  for(const name of ['noMotion','warm']) {
    try {document.documentElement.classList.toggle(name,localStorage.getItem('arena.'+name)==='1')}catch{ /* device storage unavailable */ }
  }
}

function Settings({live,personal}:{live:boolean,personal:boolean}) {
  const {t}=useTranslation()
  return <div className="settings"><p>{t('settingsInfo')}</p>
    {['noMotion','warm'].map(name=><label key={name}>
      <input type="checkbox" defaultChecked={document.documentElement.classList.contains(name)}
        onChange={event=>{
          const value=event.currentTarget.checked
          document.documentElement.classList.toggle(name,value)
          try {localStorage.setItem('arena.'+name,value?'1':'0')}catch{ /* tab only */ }
        }}/>{t(name)}</label>)}
    <h2>{t('privacyLabel')}</h2><p>{t('privacyConnected')}</p>
    {live?<><details><summary>{t('privacyLabel')}</summary><p>{t('privacy')}</p></details><button className="link" onClick={()=>{const account=document.getElementById('account');account?.querySelector('details')?.setAttribute('open','');account?.focus()}}>{t('liveControls')}</button></>:<p>{t(personal?'localNote':'sampleNote')}</p>}
  </div>
}

export function Profile({vault,data,book,pin,wear,personal,live,guided,preference,seen,note}:{vault?:boolean,guided:boolean,preference:(v:boolean)=>void,seen:string[],note:(key:string)=>void,data:Snapshot,book:Journal,pin:string,wear:(key:string)=>void,personal:boolean,live:boolean}){
  const [mode,set]=useState('yourStory')
  const {t,i18n}=useTranslation()
  const selected=book.earned.find(a=>a.id===pin)
  const rank=ranks.find(([key,level])=>pin===key&&data.level>=level)?.[0]??data.rank
  const months=new Map<string,number>()
  for(const row of data.calendar){
    const key=stamp(row.day).toLocaleDateString(i18n.language,{month:'long',year:'numeric',timeZone:'UTC'})
    months.set(key,(months.get(key)??0)+1)
  }
  return <>
    {live&&vault&&<Vault key={i18n.language}/>}
    <div className="pills">{['yourStory','rankPath','seasons','settings'].map(tab=>
      <button key={tab} onClick={()=>{set(tab);if(tab==="rankPath")note(tab)}} aria-pressed={tab===mode}>{t(tab)}</button>)}</div>
    {mode==='seasons'?<Seasons book={book}/>:mode==='settings'?<><label><input type="checkbox" checked={guided} onChange={e=>preference(e.target.checked)}/>{t("guidance")}</label><Settings live={live} personal={personal}/></>:<>
      <div className="showcase">
        <Medal motif={selected?.motif??'crown'} tier={selected?.tier??(data.level>=8?2:data.level>=4?1:0)}/>
        <div><small>{t('privateLabel')} / {t('current',{level:data.level})} · {data.xp.toLocaleString(i18n.language)} XP</small>
          <h2>{t(selected?.motif??rank)}</h2><p>{t(data.personality)} · {book.collected.length} {t('badgeLabel')}</p>
        </div>
      </div>
      {mode==='rankPath'?<>
        <details><summary>{t('proof')}</summary><p>{t('rankInfo')}</p></details>
        {ranks.map(([id,level])=><div key={id} className="audit">
          <div><b>{t(id)}</b><p>{t('current',{level})} · {threshold(level).toLocaleString(i18n.language)} XP</p></div>
          {data.level>=level?<button aria-pressed={!selected&&rank===id} onClick={()=>wear(id)}>{t(!selected&&rank===id?'pinned':'display')}</button>:<span>{t('locked')}</span>}
        </div>)}
      </>:<>
        {guided&&!seen.includes('rankPath')&&<button className="discovery" onClick={()=>{set('rankPath');note('rankPath')}}>{t('discoverReward')} →</button>}
        <details><summary>{t('numbers')}</summary>
        {book.first!==undefined && <div className="audit">{t('dayOne')}<b>{formatted(book.first,i18n.language)}</b></div>}
        <div className="audit">{t('sessions')}<b>{data.sessions}</b></div>
        <div className="audit">{t('days')}<b>{data.days}</b></div>
        <div className="audit">{t('active')}<b>{data.weeks}</b></div>
        </details><Story data={data}/>
        {!!months.size && <details><summary>{t('months')}</summary>
          {[...months].reverse().map(([month,count])=><div className="audit" key={month}>{month}<b>{count} · {t('days')}</b></div>)}
        </details>}
      </>}
    </>}
  </>
}
