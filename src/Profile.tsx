import {seasonalRecords,divisions} from './divisions'
import {PrivateStore,type StoreProps} from './PrivateStore'
import {OwnerShowcase} from './OwnerShowcase'
import { PrivatePreferences } from './PrivatePreferences'
import {stageKey,useRequirement} from './Collection'
import {useInbox,sharedAvailable} from './Inbox'
import {Vault} from './Vault'
import { seasonHistory,Seasons } from './Events'
import { useRef, useState } from 'react'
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

function ThemeChoice(){
  const {t}=useTranslation()
  return (<label>
        <input type="checkbox" aria-label={t('warm')} defaultChecked={document.documentElement.classList.contains('warm')}
          onChange={event=>{
            const value=event.currentTarget.checked
            document.documentElement.classList.toggle('warm',value)
            try {localStorage.setItem('arena.warm',value?'1':'0')}catch{ /* tab only */ }
          }}/><span>{t('warm')}<em>{t('warmNote')}</em></span></label>)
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

const systemMotion=matchMedia('(prefers-reduced-motion: reduce)')
function applyMotion(){
  const root=document.documentElement
  const mode=root.dataset.motion
  root.classList.toggle('noMotion',mode==='reduced'||(mode!=='enabled'&&systemMotion.matches))
}

export function preferences(){
  try {
    document.documentElement.dataset.motion=localStorage.getItem('arena.motion')??
      (localStorage.getItem('arena.noMotion')==='1'?'reduced':'system')
  }catch{ /* tab only */ }
  applyMotion()
  systemMotion.addEventListener('change',applyMotion)
  try {document.documentElement.classList.toggle('warm',localStorage.getItem('arena.warm')==='1')}catch{ /* tab only */ }
}

type ProfileProps={trophy?:number,seasons:()=>void,shop?:StoreProps,entry:string,language:(lng:string)=>void,vault?:boolean,guided:boolean,preference:(v:boolean)=>void,seen:string[],note:(key:string)=>void,
  data:Snapshot,book:Journal,display:Display,personal:boolean,live:boolean,replay:()=>void,friends:(mode:'manual'|'shared')=>void,visitControls?:React.ReactNode,connection?:{checked:number,total:number,preferences?:boolean,zone?:string}}

function Settings(props:ProfileProps) {
  const {t,i18n}=useTranslation()
  const {live,personal,guided,preference,replay,friends,data,connection}=props
  const inbox=useInbox()
  return <div className="settings">
    <section>
      <h2 id="language-title">{t('language')}</h2>
      <label><select aria-labelledby="language-title" value={i18n.language} onChange={e=>props.language(e.target.value)}>
        <option value="en" lang="en">English</option><option value="pt-PT" lang="pt-PT">Português (Portugal)</option>
      </select></label>
    </section>
    <section>
      <h2>{t('displayPrefs')}</h2>
      <label>{t('animations')}<select defaultValue={document.documentElement.dataset.motion??'system'} onChange={event=>{
        const mode=event.target.value
        document.documentElement.dataset.motion=mode
        applyMotion()
        try {localStorage.setItem('arena.motion',mode)}catch{ /* tab only */ }
      }}>
        <option value="system">{t('systemDefault')}</option>
        <option value="enabled">{t('enabledMotion')}</option>
        <option value="reduced">{t('noMotion')}</option>
      </select></label>
      <ThemeChoice/>
      <p>{t('devicePrefs')}</p>
      {live && connection?.preferences && <PrivatePreferences guided={guided} preference={preference}/>}
    </section>
    <section>
      <h2>{t('trainingPrefs')}</h2>
      <label><input type="checkbox" aria-label={t("guidance")} checked={guided} onChange={e=>preference(e.target.checked)}/>
        <span>{t("guidance")}<em>{t('guideNote')}</em></span></label>

      {props.visitControls??(data.days>=4&&<button className="link" onClick={replay}>{t('again')} ↻</button>)}
      <p>{t('calendarPolicy',{zone:connection?.zone??Intl.DateTimeFormat().resolvedOptions().timeZone})}</p>
    </section>
    <section>
      <h2>{t('privacyPrefs')}</h2>
      {inbox?.owner&&sharedAvailable()&&<label><input type="checkbox" checked={inbox.visible} onChange={event=>inbox.show(event.target.checked)}/>{t('boardInbox')}</label>}
      <p>{t('privacyBrief')}</p>
      <button className="link" onClick={()=>friends('manual')}>{t('codePrefs')} →</button>
      {sharedAvailable()&&<button className="link" onClick={()=>friends('shared')}>{t('inboxPrefs')} →</button>}
    </section>
    <section>
      <h2>{t('accountPrefs')}</h2>
      {connection&&<><b>✓ {t('connected')}</b>
        <p>{t('complete')} · {connection.total.toLocaleString(i18n.language)}</p>
        <p>{t('checked')} · {new Date(connection.checked).toLocaleString(i18n.language,{dateStyle:'medium',timeStyle:'short'})}</p></>}
      {live&&<p>{t('syncScope')}</p>}
      {!live&&<p>{t(personal?'localNote':'offlineAccount')}</p>}
    </section>
    <section>
      <h2>{t('dataControls')}</h2>
      {live?<><details><summary>{t('privacyLabel')}</summary><p>{t('privacy')}</p></details>
        <button onClick={()=>{const account=document.getElementById('account');account?.querySelector('details')?.setAttribute('open','');account?.focus()}}>{t('liveControls')}</button>
      </>:<p>{t(personal?'profileScope':'demoScope')}</p>}
    </section>
  </div>
}

export function Profile(props:ProfileProps){
  const {vault,data,book,display,live,note}=props
  const requirement=useRequirement()
  const trophy=props.trophy===undefined?undefined:seasonalRecords(book).find(r=>r.key===props.trophy&&r.points>=60)
  const inventory=display.cards.flatMap(card=>{
    const prize=card.stages.find(stage=>stage.tier===3)
    if(!prize||(prize.group==='secret'&&prize.date===undefined))return []
    return [{prize,root:card.stages[0]!}]
  }).sort((a,b)=>Number(a.prize.date===undefined)-Number(b.prize.date===undefined))
  const {pin,wear}=display
  const [mode,set]=useState(props.entry)
  const {t,i18n}=useTranslation()
  const selected=book.earned.find(a=>a.id===pin)
  const rank=ranks.find(([key,level])=>pin===key&&data.level>=level)?.[0]??data.rank
  const equipped=selected?.motif??rank
  const ready=data.days>=4
  const portrait=display.avatar?.motif??personalities[data.personality]??'bag'
  const personality=ready?data.personality:'forming'
  const nextLevel=t('until',{level:data.level+1,xp:(data.next-data.xp).toLocaleString(i18n.language)})
  const editor=useRef<HTMLDetailsElement>(null)
  function inspectRewards(id:string){
    const list=document.querySelector<HTMLDetailsElement>('#'+id)
    if(!list)return
    list.open=true
    list.querySelector('summary')?.focus()
    list.scrollIntoView({block:'start'})
  }
  function editSlot(index:number){
    const panel=editor.current!
    panel.open=true
    const field=panel.querySelectorAll<HTMLSelectElement>('.customize select')[index+1]??panel.querySelector('input')!
    field.focus()
    field.scrollIntoView({block:'center'})
  }
  const stamps=seasonHistory(book)
  const stats=[[data.sessions,'sessions'],[data.days,'days'],[data.weeks,'active'],[book.collected.length,'collection']] as const
  return <>
    <div className="pills pageTabs" role="group" aria-label={t('profile')}>{['yourStory','rankPath','settings'].map(tab=>
      <button key={tab} onClick={()=>{set(tab);if(tab==="rankPath")note(tab)}} aria-pressed={tab===mode}>{t(tab)}</button>)}</div>
    {mode==='settings'?<Settings {...props}/>:<>
      <div className="showcase">
        <div className="playerPortrait" style={props.shop?.state.worn?{outline:'5px '+props.shop.state.worn.edge+' '+props.shop.state.worn.color}:undefined} role="img" aria-label={t(display.avatar?.motif??personality)}>
          <Medal motif={portrait}/>
        </div>
        <div>
          <h2 dir="auto">{display.alias.trim()||t('playerFallback')}</h2>
          {trophy&&<button className="link" onClick={props.seasons}>
            <Medal motif="festival" tier={trophy.tier}/>
            {t('seasonName',{season:trophy.key%4+1,year:Math.floor(trophy.key/4),tour:t('seasonLabel')})} · {t(divisions[trophy.tier]!)}
          </button>}
          <p className="portraitName">{t('identity')} &middot; {t(personality)}</p>
          <p className="careerLine">
            <span>{t(equipped===data.rank?'permanentRank':'titleChoice')}</span>
            <strong>{t(equipped)}</strong>
            {equipped!==data.rank&&<span>{t('permanentRank')} &middot; {t(data.rank)}</span>}
            <span>{t('current',{level:data.level})}</span>
          </p>
          <div className="rankLine">
            <progress aria-label={t('rank')} aria-valuetext={nextLevel}
              value={data.xp-data.floor} max={data.next-data.floor}/>
            <XP value={data.xp}/>
          </div>
          <p className="nextStep">{nextLevel}</p>
          {mode==='yourStory'&&<RankHint data={data}/>}
          <details ref={editor} className="wardrobe"><summary>{t('playerEdit')}</summary>
            <label>{t('playerAlias')}<input maxLength={28} autoComplete="off" value={display.alias} onChange={event=>display.setAlias(event.target.value)}/></label>
            <label className="avatarPicker">{t('avatarChoice')}
              <select value={display.avatar?.id??''} onChange={event=>display.setAvatar(event.target.value)}>
                <option value="">{t('defaultAvatar')}</option>
                {display.portraits.map(art=><option key={art.id} value={art.id}>{t(art.motif)}</option>)}
              </select>
            </label>
            <Customize {...props}/>
            {live&&props.personal&&props.connection?.preferences&&<OwnerShowcase display={display}/>}
          </details>
        </div>
      </div>
      {mode==='rankPath'?<>
        <div className="pathIntro">
          <h2>{t('rankPath')}</h2>
          <p>{t('pathHelp')}</p>
          <b>{nextLevel}</b>
          <RankHint data={data}/>
          <details><summary>{t('proof')}</summary><p>{t('rankInfo')} {t('ranksIntro')}</p></details>
        </div>
        <ol className="promotion">{ranks.map(([id,level])=><li key={id} aria-current={data.rank===id?'step':undefined}>
          <div><small>{t('current',{level})} &middot; {threshold(level).toLocaleString(i18n.language)} XP</small>
          <h2>{t(id)}</h2>
          {data.level<level&&<p>{t('gapXP',{count:threshold(level)-data.xp})}</p>}</div>
          {data.level>=level?<button aria-pressed={!selected&&rank===id} onClick={()=>wear(id)}>{t(!selected&&rank===id?'pinned':'display')}</button>:<span>{t('locked')}</span>}
        </li>)}</ol>
      </>:<>
        <dl className="totals" aria-label={t('numbers')}>{stats.map(([value,key])=><div key={key}>
          <dt>{t(key)}</dt><dd>{value.toLocaleString(i18n.language)}</dd>
        </div>)}</dl>
        <div className="playerGrid">
          <section className="featuredShelf"><h2>{t('featureMedals')}</h2>
            <Showcase display={display} onEdit={editSlot}/>
            {!book.earned.length&&<p>{t('emptyMedals')}</p>}
          </section>
          <div className="inventory"><h2>{t('inventory')}</h2>
            {props.shop&&<PrivateStore {...props.shop}/>}
            <div className="rewardList">
            <div><small>{t('themes')}</small><ThemeChoice/></div>
            <div><small>{t('titleChoice')}</small>
            <button className="link" onClick={()=>editSlot(-1)}>{t(equipped)} &rarr;</button></div>
            <div><small id="pin-name">{t('specialPins')}</small>
              <button className="link" aria-describedby="pin-name" onClick={()=>inspectRewards('pin-list')}>{inventory.filter(item=>item.prize.date!==undefined).length} / {inventory.length} &rarr;</button></div>
            <div><small id="stamp-name">{t('seasonBook')}</small>
              <button className="link" aria-describedby="stamp-name" onClick={()=>inspectRewards('stamp-list')}>{[...stamps.values()].filter(types=>types.size>=3).length} &rarr;</button></div>
            </div>
        <details id="pin-list"><summary>{t('specialPins')}</summary>
            <div className="pinInventory">{inventory.map(({prize,root})=>{
            const equipped=display.slots.findIndex(slot=>slot?.key===stageKey(prize))
            return <div className="audit" key={stageKey(prize)}>
              <Medal motif={root.motif} tier={3} locked={prize.date===undefined}/>
              <span>{t(prize.motif)} · {t(prize.date===undefined?'locked':equipped>=0?'pinned':'unlocked')}</span>
              <small>{requirement(prize)}</small>
              {equipped>=0?<button onClick={()=>display.place(equipped,'')}>{t('removeSpot')}</button>:
                prize.date!==undefined&&<select value="" aria-label={t('pin')+' '+t(prize.motif)} onChange={event=>{if(event.target.value)display.place(Number(event.target.value),stageKey(prize))}}>
                  <option value="">{t('pin')}</option>
                  {display.slots.map((slot,i)=><option key={i} value={i}
                    disabled={slot?.root!==root.id&&display.slots.some(other=>other?.root===root.id)}>
                    {t('spotlight',{count:i+1})} / {slot?t(slot.award.motif):t('freeSpot')}
                  </option>)}
                </select>}
            </div>
          })}</div>
        </details>
        <details id="stamp-list"><summary>{t('seasonBook')}</summary><Seasons book={book}/></details>
          </div>
          {!!data.days&&<Activity book={book} data={data}/>}
          <details className="habits"><summary>{t('evolve')}</summary>
            <div className="mini"><Medal motif={personalities[data.personality]??'bag'}/><b>{t(personality)}</b></div>
            {ready?<Story data={data}/>:<p>{t('remaining',{count:4-data.days})}</p>}
          </details>
        </div>
      </>}
    </>}
    {live&&vault&&<Vault key={i18n.language}/>}
  </>
}
