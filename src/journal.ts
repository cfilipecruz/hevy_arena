import { scores } from './lab/progression'
import type { portrait } from './portrait'

export type Snapshot = ReturnType<typeof portrait>
export const monday = (day:number)=>day-(day+3)%7
export const stamp = (d:number)=>new Date(d*86400000)
export function formatted(day:number, lang:string) {
  return stamp(day).toLocaleDateString(lang,{dateStyle:'medium',timeZone:'UTC'})
}
const catalog = [
  ['debut','star','career',1,0],
  ['double','bolt','career',2,0],
  ['ten','summit','career',10,1],
  ['month','sun','rhythm',4,0],
  ['season','crown','rhythm',12,1],
  ['encore','encore','returning',1,1],
  ['year','year','rhythm',52,2],
  ['century','century','career',100,2],
  ['rooster','rise','clock',8,0],
  ['owl','moon','clock',8,0],
  ['lunch','fork','clock',6,0],
  ['brunch','cup','clock',8,1],
  ['alarm','alarm','rhythm',12,1],
  ['tour','compass','variety',7,1],
  ['spectrum','prism','variety',10,2],
  ['twins','mirror','variety',3,1],
  ['plot','shuffle','variety',1,2],
  ['anniversary','cake','career',1,2],
  ['archivist','book','returning',1,2],
  ['reunion','loop','returning',1,1],
  ['monday','flag','rhythm',10,0],
  ['pairs','link','rhythm',6,1],
  ['improve','steps','rhythm',1,1],
  ['keeper','tortoise','career',156,3],
  ['museum','mammoth','secret',48,3],
  ['weekendReturn','slipper','secret',1,1],
  ['split','toast','secret',1,0],
  ['turn','rocket','secret',1,0],
  ['nap','bear','secret',1,1],
  ['round','planet','secret',3,1],
  ['ticket','ghost','secret',1,2],
  ['rerun','cassette','secret',3,2],
  ['dynasty','dragon','secret',4,3],
  ['leap','frog','secret',1,2],
  ['bookend','doors','secret',1,1],
  ['bingo','grid','secret',12,2],
] as const
export type BadgeId = typeof catalog[number][0]
export type Award = { id:BadgeId, motif:typeof catalog[number][1], group:string, goal:number, tier:number, value:number, date?:number }
export type Week = { start:number, days:number[], xp:number, identity:string, total:number, awards:Award[] }
export const weeklyXP = [0,...scores.map((_,i)=>scores.slice(0,i+1).reduce((a,b)=>a+b,0))]

export function journal(data:Snapshot) {
  const prizes = new Map<BadgeId,Award>()
  for(const [id,motif,group,goal,tier] of catalog) prizes.set(id,{id,motif,group,goal,tier,value:0})
  const history = new Map<number,Week>()
  const months = new Set<number>(), weekdays = new Set<number>(), hours = new Map<number,number>()
  const openings = new Set<number>(), shifts = new Map<number,Set<string>>()
  const records = data.calendar
  const first = records[0]?.day
  const periods=new Map<number,number>()
  const years=new Map<number,number>(), birthdays=new Map<number,number>()
  const anniversary3=stamp(first??0)
  anniversary3.setUTCFullYear(anniversary3.getUTCFullYear()+3)
  const activeMonths=new Set<number>()
  const anniversary5=stamp(first??0)
  anniversary5.setUTCFullYear(anniversary5.getUTCFullYear()+5)
  let early=false,late=false,returnWeek:number|undefined
  let previous:number|undefined, comeback:number|undefined, total=0
  for (const [i,{day,hour,identity}] of records.entries()) {
    const start = monday(day)
    const w:Week = history.get(start) ?? {start,days:[],xp:0,identity,total,awards:[]}
    history.set(start,w)
    w.days.push(day)
    w.identity = identity
    const xp = weeklyXP[Math.min(3,w.days.length)]!
    total += xp-w.xp
    w.total=total
    w.xp=xp
    function mark(id:BadgeId,value?:number) {
      const item=prizes.get(id)!
      item.value=value===undefined?item.value+1:Math.max(item.value,value)
      if(item.date===undefined && item.value>=item.goal) {
        item.date=day
        w.awards.push(item)
      }
    }
    for (const id of ['debut','double','ten','century'] as const) mark(id,i+1)
    for (const id of ['month','season','year'] as const) mark(id,history.size)
    if(hour<9) mark('rooster')
    if(hour>=18) mark('owl')
    if(hour>=12 && hour<14) mark('lunch')
    if(day-start>=5) mark('brunch')
    if(day===start) mark('monday')
    weekdays.add(day-start)
    mark('tour',weekdays.size)
    hours.set(hour,(hours.get(hour)??0)+1)
    mark('spectrum',hours.size)
    mark('alarm',hours.get(hour))
    const times=shifts.get(start)??new Set<string>()
    if(times.size<2 && (hour<9||hour>=18)) {
      times.add(hour<9?'am':'pm')
      if(times.size===2) mark('twins')
    }
    shifts.set(start,times)
    if(w.days.length===2) mark('pairs')
    const date=stamp(day)
    const year=date.getUTCFullYear()
    activeMonths.add(year*12+date.getUTCMonth())
    if(date>=anniversary5) mark('museum',activeMonths.size)
    const slot=date.getUTCMonth()*100+date.getUTCDate()
    birthdays.set(slot,(birthdays.get(slot)??0)+1)
    mark('rerun',birthdays.get(slot))
    early ||= hour<9
    late ||= hour>=18
    if(early && late) mark('split',1)
    if(previous!==undefined && stamp(previous).getUTCFullYear()!==year && day-previous<=14) mark('turn',1)
    if(w.days.length===1) {
      // Credit each week to the year of its first eligible day.
      years.set(year,(years.get(year)??0)+1)
      if(returnWeek!==undefined && start===returnWeek+7) mark('nap',1)
      periods.set(start,hour<9?0:hour>=18?2:1)
      if([0,7,14].every(offset=>history.has(start-offset))) {
        const phases=[0,7,14].map(offset=>periods.get(start-offset))
        if(new Set(phases).size===3) mark('round',3)
      }
    }
    if(date>=anniversary3) {
      mark('keeper',history.size)
      mark('dynasty',[...years.values()].filter(count=>count>=36).length)
    } else {
      prizes.get('keeper')!.value=history.size
    }
    months.add(date.getUTCMonth())
    mark('bingo',months.size)
    if(date.getUTCMonth()===1 && date.getUTCDate()===29) mark('leap')
    if(date.getUTCDate()===1) openings.add(day)
    if(stamp(day+1).getUTCDate()===1 && openings.has(day-date.getUTCDate()+1)) mark('bookend')
    if(first!==undefined) {
      const anniversary=stamp(first)
      anniversary.setUTCFullYear(anniversary.getUTCFullYear()+1)
      if(date>=anniversary) mark('anniversary',1)
      if(start-monday(first)>=49 && w.days.length===1) {
        const active=(offset:number)=>[0,7,14,21].filter(k=>history.has(start-offset-k)).length
        if(active(28)>0 && active(0)>active(28)) mark('improve')
      }
    }
    if(comeback!==undefined && day-comeback<=14) mark('reunion',1)
    comeback=undefined
    if(previous!==undefined && day-previous>=14) {
      if(day-start>=5 && previous-monday(previous)<5) mark('weekendReturn',1)
      returnWeek=start
      if(day-previous>=180 && date.getUTCDay()===stamp(previous).getUTCDay()) mark('ticket',1)
      mark('encore')
      comeback=day
      if(day-previous>=90) mark('archivist')
    }
    const before=records[i-12]?.identity
    if(i>=23 && identity!=='freestyle' && before!=='freestyle' && before!==identity) mark('plot',1)
    previous=day
  }
  const awards=[...prizes.values()]
  const earned=awards.filter(a=>a.date!==undefined).sort((a,b)=>b.date!-a.date!)
  const upcoming=awards.filter(a=>a.date===undefined && a.group!=='secret').sort((a,b)=>b.value/b.goal-a.value/a.goal)
  const current=monday(data.today)
  return {awards,earned,upcoming,history,current,first}
}
export type Journal=ReturnType<typeof journal>
