import { Ledger } from './Ledger'
import { scores } from './lab/progression'
import { Profile, RankHint, Story } from './Profile'
import { Weeks, missionKey } from './Weeks'
import { Collection } from './Collection'
import { journal, formatted } from './journal'
import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Medal, type Motif } from './Medal'
import { examples, sample, type portrait } from './portrait'
import './reveal.css'

import './studio.css'
const icons:Record<string,Motif> = { dawn:'dawn',night:'night',weekend:'calendar',freestyle:'bolt' }
type Result = ReturnType<typeof portrait>
type Page = 'intro'|'reveal'|'home'|'collection'|'missions'|'profile'

export function Experience({result,expiry}:{result?:Result,expiry?:number}) {
  const { t } = useTranslation()
  const [index,setIndex] = useState(0)
  const snapshot=useMemo(()=>result??sample(index),[index,result])
  return <>
    <div className="strip"><small>{result?t('personal'):t('example')+' / '+(index<4?t('week'):t('starting'))}</small>
      {!result && <button className="link" onClick={()=>setIndex((index+1)%examples.length)}>{t('switchProfile')} ↻</button>}
    </div>
    <Journey key={index} personal={!!result} data={snapshot} expiry={expiry}/>
  </>
}

function Journey({data,expiry,personal}:{data:Result,expiry?:number,personal:boolean}) {
  const { t, i18n } = useTranslation()
  const {personality:id, sample:size, matches, days, weeks, missions} = data
  const ready = size>=4
  const [page,setPage] = useState<Page>(()=>{
    try { if(expiry && sessionStorage.getItem('arena.seen')===String(expiry)) return 'home' } catch { /* optional */ }
    return 'intro'
  })
  const focus = useRef<HTMLHeadingElement>(null)
  function go(to:Page) {
    if (expiry && to!=='intro' && ready) {
      try { sessionStorage.setItem('arena.seen',String(expiry)) } catch { /* optional */ }
    }
    setPage(to)
    requestAnimationFrame(()=>focus.current?.focus())
  }
  const book=useMemo(()=>journal(data),[data])
  const [reactions,save]=useState<Record<number,string>>({})
  const [pin,wear]=useState('')
  const n = (value:number)=>value.toLocaleString(i18n.language)
  const medals=book.earned
  const title = ready?t(id):t(days?'forming':'empty')
  const next = t('remaining',{count:4-size})
  const starts = data.calendar.slice(-size)
  const early = starts.filter(r=>r.hour<9).length
  const late = starts.filter(r=>r.hour>=18).length
  const fact = t(id+'Evidence',{matches,size,early,late,mid:size-early-late})
  const quip = id==='freestyle' && new Set(starts.map(r=>r.hour)).size<=2
    ? t('clockQuip') : t(id+'Humor'+(weeks%2))
  const evidence = <details>
    <summary>{t('proof')}</summary>
    <p>{t('rolling',{size,threshold:Math.ceil(size*2/3)})}</p>
    {data.evidence.map(pattern=><div key={pattern.id} className="audit">
      <span>{t(pattern.id+'Rule')}</span><b>{pattern.matches} / {size}</b>
    </div>)}
    <p>{t('eligible')}</p><Story data={data}/>
  </details>
  const heading = {ref:focus,tabIndex:-1}
  const summary = <div className="record">
    <div><b>{n(days)}</b><small>{t('days')}</small></div>
    <div><b>{n(weeks)}</b><small>{t('active')}</small></div>
    <div><b>{n(medals.length)}</b><small>{t('badgeLabel')}</small></div>
  </div>
  const medal = ready ? <Medal motif={icons[id]!} legend={title}/> : <div className="forming" aria-hidden="true">{size} / 4</div>
  const identity = <>
    <small>{t(ready?'identity':'starting')}</small>
    <h1 className={title.split(' ').some(w=>w.length>10)?'long':''} {...heading}>{title}</h1>
    <b>{ready?fact:next}</b>
    <p>{ready?quip:t('eligible')}</p>
  </>
  if(page==='intro' && ready) return <section className="hero ceremony">
    <div className="art"><div className="seal" aria-hidden="true"><div>?</div>
      <svg viewBox="-110 -110 220 220">
        {Array.from({length:size},(_,i)=><g key={i} transform={'rotate('+(i*360/size)+')'}>
          <path d="M-5 -90 0 -99 5 -90 0 -81Z" fill="currentColor"/>
          <path d="M0 -77V-68" stroke="currentColor" strokeWidth="2"/>
        </g>)}
      </svg></div></div>
    <div className="copy"><small>{t('clue',{size})}</small>
      <h1 {...heading}>{t('mystery')}</h1>
      <p>{t(id+'Hint',{matches,size})}</p>
      <button onClick={()=>go('reveal')}>{t('discover')} →</button>
      <button className="link" onClick={()=>go('home')}>{t('skip')}</button>
    </div>
  </section>
  if(page==='reveal' && ready) return <section className="hero ceremony unveiled">
    <div className="art" key="unveiled">{medal}</div>
    <div className="copy">{identity}{summary}
      <button onClick={()=>go('home')}>{t('enter')} →</button>
    </div>
  </section>
  const target=missions.find(m=>m.progress<m.target)
  const reason = !ready?next:target?t('return',{xp:scores[target.target-1]}):t('rest')
  return <>
    <nav>{(['home','collection','missions','profile'] as const).map(key=><button key={key} aria-current={(page==='intro'?'home':page)===key?'page':undefined}
      onClick={()=>go(key)}>{t(key)}</button>)}</nav>
    {page==='profile'?<section><h1 {...heading}>{t('profile')}</h1>
      <Profile data={data} book={book} pin={pin} wear={wear} personal={personal} live={!!expiry}/>
    </section>:page==='collection' ? <section><h1 {...heading}>{t('badgeLabel')}</h1>
      <Collection book={book} pin={pin} wear={wear}/>
    </section> : page==='missions' ? <section><h1 {...heading}>{t('weekly')}</h1><Weeks book={book} reactions={reactions} react={(start,id)=>save(old=>({...old,[start]:id}))}/>
    </section> : <>
      <section className="hero">
        <div className="art">{medal}</div>
        <div className="copy">{identity}
          {ready && evidence}
          {ready && <button className="link" onClick={()=>go('intro')}>{t('again')} ↻</button>}
        </div>
      </section>
      <div className="panels dashboard">
        <section><small>{t('rank')}</small>
          <div className="strip"><b>{t('current',{level:data.level})} · {t(data.rank)}</b><span>{n(data.xp)} XP</span></div>
          <progress aria-label={t('rank')} value={data.xp-data.floor} max={data.next-data.floor}/>
          <p>{t('until',{xp:n(data.next-data.xp),level:data.level+1})}</p>
          <details><summary>{t('breakdown')}</summary>
            <RankHint data={data}/><p>{t('allocation')}</p>
            {data.credits.map(({value,count},i)=><div className="audit" key={value}>
              <span>{t('creditDay',{day:i+1})} · {n(count)} × {value}</span><b>{n(count*value)} XP</b>
            </div>)}
          </details>
          <Ledger book={book}/>
        </section>
        <section className="reward"><small>{t('collection')}</small>
          <p>{t('saved',{count:medals.length})}</p>
          {medals[0] && <div className="mini"><Medal motif={medals[0].motif} tier={medals[0].tier}/><div>
            <small>{t('recentMedal')}</small><div>{t(medals[0].motif)}</div><p>{formatted(medals[0].date!,i18n.language)}</p></div></div>}
          {book.upcoming[0] && <p>{t('nextUnlock')} · {t(book.upcoming[0].motif)} · {book.upcoming[0].value}/{book.upcoming[0].goal}</p>}
          <button onClick={()=>go('collection')}>{t('viewAll')} →</button>
        </section>
        <section><small>{t('weekly')} · +{book.history.get(book.current)?.xp??0} XP</small>
          <h2>{t(target?missionKey(book.current,target.target):'done')}</h2>
          <div className="segments" aria-hidden="true">{missions.map(m=><span key={m.id} className={m.target===m.progress?'lit':''}/>)}</div>
          <p>{reason}</p>
          <button className="link" onClick={()=>go('missions')}>{t('missions')} →</button>
        </section>
      </div>
    </>}

  </>
}
