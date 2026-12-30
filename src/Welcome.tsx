import {useOwnerHeaders} from './ownerSession'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { WelcomeView } from '../worker/welcome'

export type VisitAccess={view:WelcomeView;refresh:()=>void}
type Preferences=WelcomeView['settings']
type Card={art:ReactNode;copy:ReactNode}

export function useVisit(access?:VisitAccess){
  const [mode,show]=useState<WelcomeView['mode']|'replay'>(access?.view.mode??'home')
  const [saved,remember]=useState<WelcomeView>()
  const [status,report]=useState<'idle'|'saving'|'failed'|'saved'>('idle')
  const busy=useRef(false)
  const {t}=useTranslation()
  const ownerHeaders=useOwnerHeaders()
  const server=access?.view
  const view=saved&&server&&saved.version>server.version?saved:server
  useEffect(()=>{
    if(server?.mode==='home'&&(mode==='return'||mode==='first'&&!saved&&server.version>0))show('home')
  },[server?.mode,server?.version,mode,saved])
  if(!view||!access)return
  const {guard,day,revision,version,settings}=view
  function finish(mute:boolean){
    if(mode==='replay'){
      show('home')
      return
    }
    void save(mute?'mute':'ack')
  }
  async function save(action:'ack'|'mute'|'settings',options?:Preferences){
    if(busy.current)return
    busy.current=true
    report('saving')
    try{
      const response=await fetch('/api/auth/hevy/'+'welcome',{method:'POST',signal:AbortSignal.timeout(15000),
        headers:{...ownerHeaders,'Content-Type':'application/json','X-Arena-Zone':Intl.DateTimeFormat().resolvedOptions().timeZone},
        body:JSON.stringify({action,guard,day,revision,version,...options})})
      if(response.status!==204){
        throw new Error()
      }
      const updated=options??(action==='mute'?{...settings,welcome:false,summary:false}:settings)
      remember({...view!,version:version+1,mode:'home',settings:updated})
      report('saved')
      show('home')
      access!.refresh()
    }catch{report('failed');access!.refresh()}
    finally{busy.current=false}
  }
  const saving=status==='saving'
  const feedback=status==='failed'?<p role="alert">{t('visitFailed')}</p>:
    status!=='idle'?<p role="status">{t(saving?'visitSaving':'savedPrefs')}</p>:null
  const controls=<fieldset disabled={saving}>
    <legend>{t('visitSettings')}</legend>
    {(['welcome','summary','celebrate'] as const).map(key=>
      <label key={key}><input type="checkbox" checked={settings[key]}
        onChange={e=>void save('settings',{...settings,[key]:e.target.checked})}/>{t('visit_'+key)}</label>)}
    {feedback}
    <button className="link" onClick={()=>{report('idle');show('replay')}}>{t('again')} ↻</button>
  </fieldset>
  return {view,mode,controls,saving,feedback,finish}
}

export function Welcome({visit,intro,identity}:{
  visit:NonNullable<ReturnType<typeof useVisit>>;intro:Card[];identity:Card
}){
  const {t,i18n}=useTranslation()
  const {view:{changes,settings,restored},mode,feedback,finish,saving}=visit
  const [step,move]=useState(0)
  const panel=useRef<HTMLElement>(null)
  useEffect(()=>{
    const heading=panel.current?.querySelector('h1')
    if(heading){
      heading.tabIndex=-1
      heading.focus({preventScroll:true})
    }
    window.scrollTo(0,0)
  },[step])
  const cards:Card[]=[]
  if(mode==='first'||mode==='replay')cards.push(...intro)
  else if(restored){
    if(settings.welcome)cards.push(identity)
    if(settings.summary)cards.push({art:intro[0]!.art,copy:<>
      <h1>{t('visitDelta')}</h1>
      <p>{t('visitRecent',{total:restored.toLocaleString(i18n.language)})}</p>
      <p>{t('visitExpired')}</p>
    </>})
  }
  else if(changes){
    if(settings.welcome)cards.push(identity)
    if(settings.summary)cards.push({art:intro[0]!.art,copy:<>
      <h1>{t('visitDelta')}</h1>
      <p>{t('visitRecent',{total:changes.recent.toLocaleString(i18n.language)})}</p>
      {changes.adjusted&&<p>{t('visitAdjusted')}</p>}
      {(['xp','medals','discoveries','quests','rewards','seasons','level'] as const).map(key=>
        changes[key]!==0&&<div className="audit" key={key}><span>{t('delta_'+key)}</span>
        <b>{changes[key].toLocaleString(i18n.language,{signDisplay:'always'})}</b></div>)}
      {changes.rank&&<p>{t('visitRank')}</p>}
      {changes.identity&&<p>{t('visitIdentity')}</p>}
    </>})
  }
  const index=Math.min(step,cards.length-1)
  const card=cards[index]
  if(!card)return null
  return <section ref={panel} tabIndex={-1} aria-label={t('visitSettings')}
    data-step={index+1} className={'hero ceremony'+(settings.celebrate?' unveiled':'')}>
    <div className="art" key={index}>{card.art}</div>
    <div className="copy">
      <small>{t(mode!=='return'?'guideLabel':'visitReturn')} · {index+1} / {cards.length}</small>
      <progress aria-label={t('visitSettings')} max={cards.length} value={index+1}/>
      {card.copy}
      {feedback}
      <button disabled={saving} onClick={()=>index===cards.length-1?finish(false):move(index+1)}>
        {t(index===cards.length-1?'enter':'visitContinue')} →</button>
      {index>0&&<button disabled={saving} className="link" onClick={()=>move(index-1)}>{t('visitBack')}</button>}
      <button disabled={saving} className="link" onClick={()=>finish(false)}>{t('skip')}</button>
      {mode==='return'&&<button disabled={saving} className="link" onClick={()=>finish(true)}>{t('visitMute')}</button>}
    </div>
  </section>
}
