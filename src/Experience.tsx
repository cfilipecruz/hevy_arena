import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Medal, type Motif } from './Medal'
import { examples, sample, type portrait } from './portrait'
import './reveal.css'

const badges = { debut:'star', double:'bolt', ten:'summit', month:'sun', season:'crown', encore:'encore', year:'year', century:'century' } as const
const icons:Record<string,Motif> = { dawn:'dawn',night:'night',weekend:'sun',freestyle:'bolt' }
type Result = ReturnType<typeof portrait>
type Page = 'intro'|'reveal'|'home'|'collection'|'missions'

export function Experience({result,expiry}:{result?:Result,expiry?:number}) {
  const { t } = useTranslation()
  const [index,setIndex] = useState(0)
  return <>
    <div className="strip"><small>{result?t('personal'):t('example')+' / '+(index<4?t('week'):t('starting'))}</small>
      {!result && <button className="link" onClick={()=>setIndex((index+1)%examples.length)}>{t('switchProfile')} ↻</button>}
    </div>
    <Journey key={index} personal={!!result} data={result ?? sample(index)} expiry={expiry}/>
  </>
}

function Journey({data,expiry,personal}:{data:Result,expiry?:number,personal:boolean}) {
  const { t, i18n } = useTranslation()
  const {personality:id, sample:size, matches, achievements, days, weeks, missions} = data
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
  const [selected,select] = useState<Motif>('star')
  const dialog = useRef<HTMLDialogElement>(null)
  const n = (value:number)=>value.toLocaleString(i18n.language)
  const medals = achievements.map(a=>badges[a]).reverse()
  const title = ready?t(id):t(days?'forming':'empty')
  const next = t('remaining',{count:4-size})
  const fact = t(id+'Evidence',{matches,size})
  const evidence = <details>
    <summary>{t('proof')}</summary>
    <p>{t('rolling',{size,threshold:Math.ceil(size*2/3)})}</p>
    {data.evidence.map(pattern=><div key={pattern.id} className="audit">
      <span>{t(pattern.id+'Rule')}</span><b>{pattern.matches} / {size}</b>
    </div>)}
    <p>{t('eligible')}</p>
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
    <h1 {...heading}>{title}</h1>
    <b>{ready?fact:next}</b>
    <p>{ready?t(id+'Humor'+(weeks%2)):t('eligible')}</p>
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
  const reason = !ready?next:target?t('return',{xp:[100,25,10][target.target-1]}):t('rest')
  return <>
    <nav>{(['home','collection','missions'] as const).map(key=><button key={key} aria-current={(page==='intro'?'home':page)===key?'page':undefined}
      onClick={()=>go(key)}>{t(key)}</button>)}</nav>
    {page==='collection' ? <section><h1 {...heading}>{t('badgeLabel')}</h1>
      {summary}
      {!medals.length && <p>{t('eligible')}</p>}
      <div className="shelf">{medals.map(key=><button key={key} onClick={()=>{select(key);dialog.current?.showModal()}}>
        <Medal motif={key} legend={t(key)}/>{t(key)}</button>)}</div>
    </section> : page==='missions' ? <section><h1 {...heading}>{t('weekly')}</h1><p>{reason}</p>
      <div className="panels">{missions.map(m=><section key={m.id}>
        <small>{t('days')} · {m.progress} / {m.target}</small><h2>{t(m.id)}</h2>
        <progress aria-label={t(m.id)} value={m.progress} max={m.target}/>
      </section>)}</div>
    </section> : <>
      <section className="hero">
        <div className="art">{medal}</div>
        <div className="copy">{identity}
          {ready && evidence}
          {ready && <button className="link" onClick={()=>go('intro')}>{t('again')} ↻</button>}
        </div>
      </section>
      <div className="panels">
        <section><small>{t('rank')}</small>
          <div className="strip"><b>{t('current',{level:data.level})} · {t(data.rank)}</b><span>{n(data.xp)} XP</span></div>
          <progress aria-label={t('rank')} value={data.xp-data.floor} max={data.next-data.floor}/>
          <p>{t('until',{xp:n(data.next-data.xp),level:data.level+1})}</p>
          <details><summary>{t('breakdown')}</summary>
            <p>{t('allocation')}</p>
            {data.credits.map(({value,count},i)=><div className="audit" key={value}>
              <span>{t('creditDay',{day:i+1})} · {n(count)} × {value}</span><b>{n(count*value)} XP</b>
            </div>)}
          </details>
        </section>
        <section className="reward"><small>{t('collection')}</small>
          <p>{t('saved',{count:medals.length})}</p>
          <button onClick={()=>go('collection')}>{t('viewAll')} →</button>
        </section>
        <section><small>{t('weekly')}</small><p>{reason}</p>
          <button className="link" onClick={()=>go('missions')}>{t('missions')} →</button>
        </section>
      </div>
    </>}
    <dialog ref={dialog} aria-labelledby="award">
      <small>ARENA / {t(personal?'personal':'example')}</small>
      <Medal motif={selected} legend={t(selected)}/>
      <h2 id="award">{t(selected)}</h2><p>{t(selected+'Info')}</p>
      <button onClick={()=>dialog.current?.close()}>{t('close')}</button>
    </dialog>
  </>
}
