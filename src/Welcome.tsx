import type {Choices,Choice} from './choices'
import {useOwnerHeaders} from './ownerSession'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { WelcomeView } from '../worker/welcome'

export type VisitAccess={view:WelcomeView;refresh:()=>void;demoKey?:string;sessionOnly?:boolean;onSeen?:()=>void}
type Preferences=WelcomeView['settings']
type Card={art:ReactNode;copy:ReactNode;accept?:()=>void;label?:string}

export function useVisit(access?:VisitAccess){
  const [mode,show]=useState<WelcomeView['mode']|'replay'>(access?.view.mode??'home')
  const [saved,remember]=useState<WelcomeView>()
  const [status,report]=useState<'idle'|'saving'|'failed'|'memory'|'saved'>('idle')
  const busy=useRef(false)
  useEffect(()=>{
    if(status!=='saved')return
    const timer=setTimeout(()=>report('idle'),2400)
    return ()=>clearTimeout(timer)
  },[status])
  const {t}=useTranslation()
  const ownerHeaders=useOwnerHeaders()
  const server=access?.view
  const current=saved&&server&&saved.version>server.version?saved:server
  useEffect(()=>{
    if(!access?.demoKey&&server?.mode==='home'&&(mode==='return'||mode==='first'&&!saved&&server.version>0))show('home')
  },[server?.mode,server?.version,mode,saved,access?.demoKey])
  if(!current||!access)return
  const view=current
  const {guard,day,revision,version,settings}=view
  function finish(mute:boolean){
    if(mode==='return'&&access?.demoKey&&!mute){
      access.onSeen?.()
      show('home')
      return
    }
    if(mode==='replay'){
      show('home')
      return
    }
    void save(mute?'mute':'ack')
  }
  async function save(action:'ack'|'mute'|'settings'|'choice'|'start',options?:Preferences,choice?:Choice,choices?:Choices){
    if(busy.current)return
    busy.current=true
    report('saving')
    try{
      const updated=options??(action==='mute'?{...settings,welcome:false,summary:false}:settings)
      const next:WelcomeView={...view!,version:version+1,mode:'home',settings:updated,choices:choices??view!.choices}
      if(access!.sessionOnly){
        remember(next);show('home');report('memory');access!.refresh();return
      }
      if(access!.demoKey){
        try{localStorage.setItem(access!.demoKey,JSON.stringify({settings:updated,choices:next.choices,version:next.version}))}
        catch{remember(next);show('home');report('memory');return}
      }else{
        const response=await fetch('/api/auth/hevy/welcome',{method:'POST',signal:AbortSignal.timeout(15000),
          headers:{...ownerHeaders,'Content-Type':'application/json','X-Arena-Zone':Intl.DateTimeFormat().resolvedOptions().timeZone},
          body:JSON.stringify({action,guard,day,revision,version,...options,choice})})
        if(response.status!==204)throw new Error()
      }
      remember(next)
      if(action==='ack'||action==='mute'||action==='start')access!.onSeen?.()
      report('saved')
      show('home')
      access!.refresh()
    }catch{report('failed');access!.refresh()}
    finally{busy.current=false}
  }
  const saving=status==='saving'
  const feedback=status==='memory'?<p role="status">{t('noVisitStorage')}</p>:status==='failed'?<p role="alert">{t('visitFailed')}</p>:
    status!=='idle'?<p role="status">{t(saving?'visitSaving':'savedPrefs')}</p>:null
  const controls=<fieldset disabled={saving}>
    <legend>{t('visitSettings')}</legend>
    {(['welcome','summary','celebrate'] as const).map(key=>
      <label key={key}><input type="checkbox" checked={settings[key]}
        onChange={e=>void save('settings',{...settings,[key]:e.target.checked})}/>{t('visit_'+key)}</label>)}
    {feedback}
    <button className="link" onClick={()=>{report('idle');show('replay')}}>{t('again')} ↻</button>
  </fieldset>
  return {saveChoice:(choice:Choice,choices:Choices)=>save(choice.kind==='start'?'start':'choice',undefined,choice,choices),replay:()=>show('replay'),view,mode,controls,saving,feedback,finish}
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
    if(settings.welcome)cards.push({art:identity.art,copy:<>
      <h1>{t('visitReturn')}</h1>
      <b>{t('visitRecent',{total:restored.toLocaleString(i18n.language)})}</b>
      <p>{t('welcomeRest')}</p>
    </>})
    if(settings.summary)cards.push({art:intro[0]!.art,copy:<>
      <h1>{t('visitDelta')}</h1>
      {!settings.welcome&&<p>{t('visitRecent',{total:restored.toLocaleString(i18n.language)})}</p>}
      <p>{t('visitExpired')}</p>
    </>})
  }
  else if(changes){
    if(settings.welcome)cards.push({...identity,copy:<>
      <h1>{t('visitReturn')}</h1>
      <b>{t('visitRecent',{total:changes.recent.toLocaleString(i18n.language)})}</b>
      {changes.adjusted&&!settings.summary&&<p>{t('visitAdjusted')}</p>}
      {changes.identity?<p>{t('visitIdentity')}</p>:<p>{t('welcomeRest')}</p>}
    </>})
    if(settings.summary)cards.push({art:changes.medals>0?intro[2]!.art:intro[0]!.art,copy:<>
      <h1>{t('visitDelta')}</h1>
      {!settings.welcome&&<p>{t('visitRecent',{total:changes.recent.toLocaleString(i18n.language)})}</p>}
      {changes.adjusted&&<p>{t('visitAdjusted')}</p>}
      {(['xp','medals','discoveries','quests','rewards','seasons','level'] as const).map(key=>
        changes[key]!==0&&<div className="audit" key={key}><span>{t('delta_'+key)}</span>
        <b>{changes[key].toLocaleString(i18n.language,{signDisplay:'always'})}</b></div>)}
      {changes.rank&&<p>{t('visitRank')}</p>}
      {changes.identity&&!settings.welcome&&<p>{t('visitIdentity')}</p>}
    </>})
  }
  const index=Math.min(step,cards.length-1)
  const card=cards[index]
  if(!card)return null
  return <section ref={panel} tabIndex={-1} aria-label={t('visitSettings')}
    data-step={index+1} className={'hero ceremony journeySteps'+(settings.celebrate?' unveiled':'')}>
    <div className="art" key={index}>{card.art}</div>
    <div className="copy" key={"text"+index}>
      <small>{t(mode!=='return'?'guideLabel':'visitReturn')} · {index+1} / {cards.length}</small>
      <progress aria-label={t('visitSettings')} max={cards.length} value={index+1}/>
      <div className="stepBody">{card.copy}</div>
      {feedback}
      <div className="stepActions">
      <button disabled={saving} onClick={()=>card.accept?card.accept():index===cards.length-1?finish(false):move(index+1)}>
        {t(card.label??(index===cards.length-1?'enter':'visitContinue'))} →</button>
      {index>0&&<button disabled={saving} className="link" onClick={()=>move(index-1)}>{t('visitBack')}</button>}
      <button disabled={saving} className="link" onClick={()=>finish(false)}>{t('skip')}</button>
      {mode==='return'&&<button disabled={saving} className="link" onClick={()=>finish(true)}>{t('visitMute')}</button>}
      </div>
    </div>
  </section>
}
