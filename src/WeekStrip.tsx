import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {formatted,stamp} from './journal'
import {type calendar} from './questPlan'

export function weekdayShort(day:number,lang:string){
  const name=stamp(day).toLocaleDateString(lang,{weekday:'short',timeZone:'UTC'})
  // Some browsers spell out Portuguese weekdays even in the short format.
  return name.replace('.','').slice(0,3)
}

export type DayChoice={selectedDay?:number,markDay:(day?:number)=>void}

export function WeekStrip({week,selectedDay,markDay}:{week:ReturnType<typeof calendar>}&DayChoice){
  const {t,i18n}=useTranslation()
  const [picked,inspect]=useState<number>()
  const dayName=(d:number,weekday:'short'|'long')=>stamp(d).toLocaleDateString(i18n.language,{weekday,timeZone:'UTC'})
  const date=(day:number)=>formatted(day,i18n.language)
  const {slots,event}=week
  const active=slots.find(s=>s.day===picked)
  const marked=slots.find(s=>s.day===selectedDay&&s.open)
  return <section className="weekStrip" aria-label={t('dayGuide')}>
    <div className="slotRow">
      {slots.map(slot=><button key={slot.day} aria-pressed={slot===active}
        aria-label={[dayName(slot.day,'long'),date(slot.day),slot.logged?'+'+slot.xp+' XP':slot===marked?t('reserved'):slot.open?t('openDay'):t('quietDay'),slot.sticker?t(event.key+'Title'):''].join(' ')}
        className={slot.logged?'visited':slot===marked?'reserved':slot.open?'free':'quiet'}
        onClick={()=>inspect(slot===active?undefined:slot.day)}>
        <span>{weekdayShort(slot.day,i18n.language)}</span>
        <b>{stamp(slot.day).getUTCDate()}</b>
        <span>{slot.sticker?'★':slot.logged?'✓':slot===marked?'◆':slot.open?'+':'–'}</span>
      </button>)}
    </div>
    {!active?<p>{marked?'◆ '+t('planDate',{date:date(marked.day)}):t('dayGuide')}</p>:
      <div className="slotDetail" aria-live="polite">
        <b>{dayName(active.day,'long')} · {date(active.day)}</b>
        {active.logged?<p>✓ +{active.xp} XP {active.sticker?' · ★ '+t(event.key+'Title'):''} {active.xp===0?t('capNote'):''}</p>:
          active.open?<p>{active.eventSlot?t(event.key==='pause'&&!event.days.length?'firstPair':'eventDay',{name:t(event.key+'Event')}):t('planNote')}</p>:<p>{t('quietDay')}</p>}
        {active.visits>0&&<p>{t('rhythmDay',{count:active.visits})}</p>}
        {active.open&&<button aria-pressed={active===marked} onClick={()=>markDay(active===marked?undefined:active.day)}>{t(active===marked?'clearDay':'planDay')}</button>}
      </div>}
  </section>
}
