import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {eventFor,formatted,type Journal,type Week} from './journal'
import {scores} from './lab/progression'
import {Medal} from './Medal'
import {Network} from './Network'
import {sharedAvailable} from './Inbox'
import {eventArt} from './Events'
import {PracticeRoom,type Trial} from './TeamRounds'
import {invite} from './team'
import {XP} from './Player'
import {Sprint} from './Sprint'

export type Tracking={
  aim?:number,from?:number,choose:(goal?:number,from?:number)=>void,
  following?:number,follow:(start?:number)=>void
}

export function FriendQuests({teamUp,trial}:{teamUp:()=>void,trial?:Trial}){
  const {t}=useTranslation()
  const [mode,open]=useState<'cover'|'shared'|'practice'>(trial?.state?'practice':'cover')
  if(mode==='practice'&&trial&&trial.state)return <PracticeRoom trial={trial} exit={()=>open('cover')}/>
  return mode==='shared'?<><button className="link" onClick={()=>open('cover')}>← {t('practiceExit')}</button><Network embedded initial=""/></>:<div className="teamCover">
    <div><small>{t('teamGoals')}</small><h2>{t('teamStart')}</h2>
      <p>{t('teamPitch')}</p>
      {trial&&<button className="tryTeam" onClick={()=>{
        if(!trial.state)trial.update(invite(Date.now()))
        open('practice')
      }}>{t(trial.state?'practiceReturn':'teamPractice')} →</button>}
      {sharedAvailable()&&<><button onClick={()=>open('shared')}>{t('teamInbox')} →</button><p>{t('teamLocal')}</p></>}
      <button className={sharedAvailable()?'link':''} onClick={teamUp}>{t('teamCodes')} →</button>
    </div>
    <div className="teamArt"><Medal motif="megaphone"/><Medal motif="link"/></div>
  </div>
}

type Board={book:Journal,visit:(mode:string)=>void,recap:(start:number)=>void}
export function Featured({showRules,book,title,goal,aim,from,choose,recap,why}:Tracking&{
  showRules?:boolean,book:Journal,title:string,goal:number,why:string,recap:(start:number)=>void
}){
  const {t,i18n}=useTranslation()
  const count=book.history.get(book.current)?.days.length??0
  const won=count>=goal
  const left=book.current+6-book.today
  const date=(day:number)=>formatted(day,i18n.language)
  return <article className={'featureQuest'+(won?' won':'')}>
    <div className="questHeading" aria-live="polite">
      <small>{won?'✓ '+t('done'):aim?t('questPlanned'):t('featuredAim')}</small>
      <span>{left?t('leftDays',{count:left+1}):t('finalDay')}</span>
    </div>
    <Sprint goal={goal} won={won}/>
    <div className="questCopy">
      <h2>{title}</h2>
      <p>{t('questDays',{count:goal})}</p>
      {!won&&<b>{t('remainingDays',{count:goal-count})}</b>}
      {from!==undefined&&<b>{t('raceTarget',{date:date(from)})}</b>}
    </div>
    <div className="questMeter">
      <b>{Math.min(count,goal)} / {goal}</b>
      <progress aria-label={title} value={Math.min(count,goal)} max={goal}/>
      <XP value={won?scores[goal-1]!:scores.slice(count,goal).reduce((sum,n)=>sum+n,0)} gain={!won}/>
    </div>
    <div className="questButtons">
      {won?<button onClick={()=>recap(book.current)}>{t('openRecap')} →</button>:
        <button aria-pressed={!!aim} onClick={()=>choose(aim?undefined:goal)}>{t(aim?'stopAim':'focusAim')}</button>}
      <details open={showRules}>
        <summary>{t('rulesAim')}</summary>
        <p>{why}</p><p>{t('creditSync')} {t('eligible')}</p><p>{t('allocation')} {t('explainCredit')}</p>
        <p>{t('dates')} · {t('soloDate',{date:date(book.current+6)})}</p>
      </details>
    </div>
  </article>
}

export function Playbook({book,visit,following}:Board&{following?:number}){
  const {t}=useTranslation()
  const event=eventFor(book,book.current)
  const tracked=following===book.current
  const reward=book.upcoming[0]
  return <div className="playbook">
    <button className="pastRoute" aria-label={t('versus')} onClick={()=>visit('versus')}>
      <Medal motif="bridge"/><span><small>{t('versus')}</small>{t('challengePast')}</span><b>↗</b>
    </button>
    <button className="eventRoute" onClick={()=>visit('events')}>
      <Medal motif={eventArt[event.key]}/><span><small>{event.hits!==undefined?'✓ '+t('done'):tracked?t('trackingEvent'):t('thisEvent')}</small>{t(event.key+'Event')}</span><b>↗</b>
    </button>
    {reward&&<details className="prizePeek">
      <summary><Medal motif={reward.motif} tier={reward.tier}/><span><small>{t('nextPrize')}</small>{t(reward.motif)}</span>
        <b>{Math.min(reward.value,reward.goal)} / {reward.goal}</b></summary>
      <p>{t(reward.motif+'Info',{count:reward.goal})}{reward.family&&reward.tier===3?' '+t('threeYears'):''}</p>
    </details>}
  </div>
}

export function PastRace({book,choose,visit,ceiling}:{ceiling:number}&Pick<Board,'book'|'visit'>&Pick<Tracking,'choose'>){
  const {t,i18n}=useTranslation()
  const weeks=[...book.history.values()].reverse().filter(w=>w.start<book.current)
  const [selected,set]=useState<number>()
  const week=weeks.find(w=>w.start===selected)??weeks[0]
  const count=book.history.get(book.current)?.days.length??0
  const goal=Math.min(3,week?.days.length??0)
  return <article className="race">
    <Medal motif="bridge" tier={2}/>
    <div><small>{t('selfLabel')}</small><h2>{t('challengePast')}</h2>
      {week?<><label>{t('racePick')}<select value={week.start} onChange={e=>set(+e.target.value)}>
        {weeks.map(w=><option key={w.start} value={w.start}>{formatted(w.start,i18n.language)} · {w.days.length}</option>)}
      </select></label>
      <p>{t('questDays',{count:goal})} · {Math.min(count,goal)} / {goal}</p>
      {goal>ceiling?<><p>{t('noRoom')}</p><button onClick={()=>visit('ahead')}>{t('nextChance')} →</button></>:goal>count?<button onClick={()=>{choose(goal,week.start);visit('nowWeek')}}>{t('raceStart')} →</button>:<b>✓ {t('raceWin')}</b>}
      <details><summary>{t('proof')}</summary><p>{t('raceRule')}</p></details></>:<p>{t('raceNone')}</p>}
    </div>
  </article>
}

function archiveMotif(book:Journal,w:Week){
  const event=eventFor(book,w.start)
  return w.awards.at(-1)?.motif??(event.hits===undefined?'star':eventArt[event.key])
}

export function Archive({book,visit,recap}:Board){
  const {t,i18n}=useTranslation()
  const [limit,more]=useState(6)
  const weeks=[...book.history.values()].reverse()
  return <section className="questArchive">
    <h2>{t('archiveWeeks')}</h2>
    {!weeks.length&&<><p>{t('noArchive')}</p><button onClick={()=>visit('nowWeek')}>{t('goalAction')} →</button></>}
    {weeks.slice(0,limit).map(w=><button key={w.start} onClick={()=>recap(w.start)}>
      <Medal motif={archiveMotif(book,w)}/>
      <span><small>{formatted(w.start,i18n.language)} – {formatted(w.start+6,i18n.language)}</small>
        {t('questsStatus',{count:Math.min(3,w.days.length)})} <XP gain value={w.xp}/></span><b>→</b>
    </button>)}
    {weeks.length>limit&&<button className="link" onClick={()=>more(limit+6)}>{t('olderWeeks')} +</button>}
  </section>
}
