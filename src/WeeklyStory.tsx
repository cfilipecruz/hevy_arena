import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Medal} from './Medal'
import {personalities,XP} from './Player'
import {eventFor,stamp,type Journal,type Week} from './journal'
import {Sticker} from './Events'

export function WeeklyStory({book,week,previous,example}:{book:Journal;week:Week;previous?:Week;example:boolean}){
  const {t,i18n}=useTranslation()
  const [page,show]=useState(0)
  const [message,report]=useState('')
  const {days,start,identity,awards,xp}=week
  const gap=previous?days[0]!-previous.days.at(-1)!:0
  const echo=days.find(day=>previous?.days.includes(day-7))
  const day=stamp(echo??days[0]!).toLocaleDateString(i18n.language,{weekday:'long',timeZone:'UTC'})
  const event=eventFor(book,start)
  const prize=awards[0]
  const priorDays=[...book.history.values()].filter(w=>w.start<start).reduce((n,w)=>n+w.days.length,0)
  const hasPortrait=priorDays+days.length>=4
  const change=priorDays>=4&&previous&&previous.identity!==identity
  const chapters=[
    {art:gap>=14?'tent' as const:echo!==undefined?'mirror' as const:'bag' as const,
      title:t(gap>=14?'storyReturn':echo!==undefined?'echoWon':!previous?'dayOne':'storyStart'),
      copy:t(gap>=14?'storyGap':echo!==undefined?'storyEcho':!previous?'storyFirst':'storyDay',{day,gap})},
    {art:hasPortrait?personalities[identity]!:'compass' as const,
      title:t(hasPortrait?identity:'forming'),
      copy:change?t('storyShift',{before:t(previous.identity),after:t(identity)}):
        t(!hasPortrait?'earlyStory':identity==='freestyle'?'storyMix':identity+'Humor'+(days.length%2))},
    {art:prize?.motif??(event.hits!==undefined?'festival' as const:'hammock' as const),
      title:t(prize?.motif??(event.hits!==undefined?event.key+'Title':'storyBank')),
      copy:prize?t(prize.motif+'Quip',{defaultValue:t('storyPrize')}):event.hits!==undefined?t(event.key+'Rule'):t('welcomeRest')}
  ]
  const chapter=chapters[page]!
  async function shareExample(){
    // Only the fictional story text. Exclude URLs, player preferences and account data.
    if(!example)return
    const text=[t('showSample'),...chapters.map(c=>c.title+' — '+c.copy)].join('\n')
    try{
      if(navigator.share)await navigator.share({text})
      else{await navigator.clipboard.writeText(text);report('storyCopied')}
    }catch(error){if(!(error instanceof DOMException&&error.name==='AbortError'))report('storyFailed')}
  }
  return <section className="storyViewer" aria-label={t('weekStory')}>
    <progress max={3} value={page+1} aria-label={t('weekStory')}/>
    <div aria-live="polite" aria-atomic="true">
      <div key={page} className="storyFrame">
        <Medal motif={chapter.art} tier={page===2?prize?.tier:undefined}/>
        <div><small>{t('weekStory')} · {page+1} / 3</small>
          <h2>{chapter.title}</h2><p>{chapter.copy}</p>
          {page===2&&<><XP value={xp} gain/>{event.hits!==undefined&&<Sticker event={event}/>}</>}
        </div>
      </div>
    </div>
    <div className="storyButtons">
      <button className="link" disabled={!page} onClick={()=>show(page-1)}>← {t('visitBack')}</button>
      <button onClick={()=>show((page+1)%3)}>{t(page===2?'storyReplay':'visitContinue')} →</button>
    </div>
    {example&&page===2&&<button className="link" onClick={shareExample}>{t('shareExample')} ↗</button>}
    {message&&<p role="status">{t(message)}</p>}
  </section>
}
