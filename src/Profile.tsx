import {IntentFields,type Intent} from './Intent'
import {sharedAvailable} from './Inbox'
import {Vault} from './Vault'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatted, monday, stamp, type Snapshot, type Journal } from './journal'
import { Medal } from './Medal'
import { threshold } from './lab/progression'

import {Activity,Customize,Showcase,XP,personalities,ranks,type Display} from './Player'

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
      <div className="timeline">{changes.reverse().map(row=><div key={row.day}>
        <Medal motif={personalities[row.identity]!}/><div><b>{t(row.identity)}</b><p>{formatted(row.day,i18n.language)}</p></div>
      </div>)}</div>
    </details>
    <details><summary>{t('otherTraits')}</summary>
      {['dawn','night','weekend','daylight','freestyle'].filter(k=>k!==data.personality).map(k=><p key={k}><b>{t(k)}</b> · {t(k+'About')}</p>)}
    </details>
  </>
}

export function preferences(){
  for(const name of ['noMotion','warm','comfort','largeText','contrast']) {
    try {document.documentElement.classList.toggle(name,localStorage.getItem('arena.'+name)==='1')}catch{ /* device storage unavailable */ }
  }
}

type ProfileProps={intent:Intent,vault?:boolean,guided:boolean,preference:(v:boolean)=>void,seen:string[],note:(key:string)=>void,
  data:Snapshot,book:Journal,display:Display,personal:boolean,live:boolean,replay:()=>void,friends:(mode:'manual'|'shared')=>void,connection?:{checked:number,total:number,zone:string,change:(value:string)=>void}}

function Settings(props:ProfileProps) {
  const {t,i18n}=useTranslation()
  const {live,personal,guided,preference,replay,friends,data,connection}=props
  return <div className="settings">
    <section>
      <h2>{t('displayPrefs')}</h2>
      <label>{t('language')}<select value={i18n.language} onChange={e=>void i18n.changeLanguage(e.target.value)}>
        <option value="en" lang="en">English</option><option value="pt-PT" lang="pt-PT">Português (Portugal)</option>
      </select></label>
      {['noMotion','warm','comfort','largeText','contrast'].map(name=><label key={name}>
        <input type="checkbox" aria-label={t(name)} defaultChecked={document.documentElement.classList.contains(name)}
          onChange={event=>{
            const value=event.currentTarget.checked
            document.documentElement.classList.toggle(name,value)
            try {localStorage.setItem('arena.'+name,value?'1':'0')}catch{ /* tab only */ }
          }}/><span>{t(name)}<em>{t(name==='noMotion'?'motionNote':name+'Note')}</em></span></label>)}
      <p>{t('devicePrefs')}</p>
    </section>
    <section>
      <h2>{t('trainingPrefs')}</h2><IntentFields intent={props.intent}/>
      <label><input type="checkbox" aria-label={t("guidance")} checked={guided} onChange={e=>preference(e.target.checked)}/>
        <span>{t("guidance")}<em>{t('guideNote')}</em></span></label>
      <details><summary>{t('playerEdit')}</summary><Customize {...props}/></details>
      {data.days>=4&&<button className="link" onClick={replay}>{t('again')} ↻</button>}
      {connection&&<label>{t('trainingZone')}<select value={connection.zone} onChange={e=>connection.change(e.target.value)}>
        {[...new Set([connection.zone,'UTC',...Intl.supportedValuesOf('timeZone')])].sort().map(z=><option key={z}>{z}</option>)}
      </select></label>}
      <p>{t('calendarPolicy',{zone:connection?.zone??Intl.DateTimeFormat().resolvedOptions().timeZone})}</p>
    </section>
    <section>
      <h2>{t('privacyPrefs')}</h2>
      <p>{t('privacyBrief')}</p>
      <button className="link" onClick={()=>friends('manual')}>{t('codePrefs')} →</button>
      {sharedAvailable()&&<button className="link" onClick={()=>friends('shared')}>{t('inboxPrefs')} →</button>}
    </section>
    <section>
      <h2>{t('accountPrefs')}</h2>
      {connection&&<><b>✓ {t('connected')}</b>
        <p>{t('complete')} · {connection.total.toLocaleString(i18n.language)}</p>
        <p>{t('checked')} · {new Date(connection.checked).toLocaleString(i18n.language,{dateStyle:'medium',timeStyle:'short'})}</p></>}
      {live?<><details><summary>{t('privacyLabel')}</summary><p>{t('privacy')}</p></details>
        <button onClick={()=>{const account=document.getElementById('account');account?.querySelector('details')?.setAttribute('open','');account?.focus()}}>{t('liveControls')}</button>
      </>:<p>{t(personal?'localNote':'offlineAccount')}</p>}
    </section>
  </div>
}

export function Profile(props:ProfileProps){
  const {vault,data,book,display,live,guided,seen,note}=props
  const {pin,wear}=display
  const [mode,set]=useState('yourStory')
  const {t,i18n}=useTranslation()
  const selected=book.earned.find(a=>a.id===pin)
  const rank=ranks.find(([key,level])=>pin===key&&data.level>=level)?.[0]??data.rank
  const ready=data.days>=4
  const stats=[[data.sessions,'sessions'],[data.days,'days'],[data.weeks,'active'],[book.collected.length,'collection']] as const
  return <>
    <div className="pills pageTabs" role="group" aria-label={t('profile')}>{['yourStory','rankPath','history','settings'].map(tab=>
      <button key={tab} onClick={()=>{set(tab);if(tab==="rankPath")note(tab)}} aria-pressed={tab===mode}>{t(tab)}</button>)}</div>
    {live&&vault&&mode==='credentials'?<Vault key={i18n.language}/>:mode==='history'?<div className="playerGrid">{data.days?<Activity data={data} book={book}/>:<p>{t('noArchive')}</p>}
      <section><h2>{t('identity')}</h2><Story data={data}/></section></div>:mode==='settings'?<Settings {...props}/>:<>
      <div className="showcase">
        <Medal motif={selected?.motif??personalities[data.personality]??'bag'} tier={selected?.tier??(data.level>=8?2:data.level>=4?1:0)}/>
        <div><small>{t('privateLabel')} · {t('current',{level:data.level})}</small>
          <h2>{t(selected?.motif??rank)}</h2>
          <p>{t(data.personality)}{(selected||rank!==data.rank)&&' · '+t(data.rank)}</p>
          <div className="rankLine"><progress aria-label={t('rank')} value={data.xp-data.floor} max={data.next-data.floor}/><XP value={data.xp}/></div>
        </div>
      </div>
      {mode==='rankPath'?<>
        <details><summary>{t('proof')}</summary><p>{t('rankInfo')} {t('ranksIntro')}</p></details>
        <div className="rankGallery">{ranks.map(([id,level],i)=><div key={id} className={'tone'+Math.floor(i/3)}>
          <Medal motif={(['bag','bolt','locker','alarm','rocket','anchor','crown','turntable','book','helm','dragon','mammoth'] as const)[i]!} tier={Math.floor(i/3)} locked={data.level<level}/>
          <b>{t(id)}</b><p>{t('current',{level})} · {threshold(level).toLocaleString(i18n.language)} XP</p>
          {data.level>=level?<button aria-pressed={!selected&&rank===id} onClick={()=>wear(id)}>{t(!selected&&rank===id?'pinned':'display')}</button>:<span>{t('locked')}</span>}
        </div>)}</div>
      </>:<>
        <details><summary>{t('numbers')}</summary><dl className="totals" aria-label={t('numbers')}>{stats.map(([value,key])=><div key={key}>
          <dt>{t(key)}</dt><dd>{value.toLocaleString(i18n.language)}</dd>
        </div>)}</dl></details>
        {guided&&!seen.includes('rankPath')&&<button className="discovery" onClick={()=>{set('rankPath');note('rankPath')}}>{t('discoverReward')} →</button>}
        <div className="playerGrid">
          <section><h2>{t('featureMedals')}</h2>
            {book.earned.length?<><Showcase display={display} book={book}/>
              <details><summary>{t('editDisplay')}</summary><Customize {...props}/></details></>:<p>{t('emptyMedals')}</p>}
          </section>

          <section className="habits"><h2>{t('identity')}</h2>
            <div className="mini"><Medal motif={personalities[data.personality]??'bag'}/><b>{t(data.personality)}</b></div>
            {ready?<details><summary>{t('proof')}</summary><Story data={data}/></details>:<p>{t('remaining',{count:4-data.days})}</p>}
          </section>
        </div>
      </>}
    </>}
    {live&&vault&&mode==='yourStory'&&<button onClick={()=>{set('credentials');window.scrollTo(0,0)}}>{t('verifyPage')}</button>}
  </>
}
