import { scores } from './lab/progression'
import type { portrait } from './portrait'

export type Snapshot = ReturnType<typeof portrait>
export const monday = (day:number)=>day-(day+3)%7
export const stamp = (d:number)=>new Date(d*86400000)
export function formatted(day:number, lang:string) {
  return stamp(day).toLocaleDateString(lang,{dateStyle:'medium',timeZone:'UTC'})
}
export const families = [["odometer","career",[25,75,250,750]],
  ["rings","career",[1,2,4,7]],
  ["helm","rhythm",[2,6,16,36]],
  ["stampBook","questsSet",[5,40,150,500]],
  ["echoDeck","questsSet",[2,12,52,156]],
  ["compassRose","variety",[2,6,15,36]],
  ["bridge","rhythm",[2,10,30,72]],
  ["sundial","clock",[2,8,24,48]],
  ["relay","quarters",[2,4,8,16]],
  ["mixTape","clock",[2,5,12,28]]] as const
const catalog = [
  ['confetti','confetti','calendarSet',1,1],
  ['parcel','parcel','calendarSet',1,1],
  ['lantern','lantern','calendarSet',1,1],
  ['clover','clover','secret',1,1],
  ['hourglass','hourglass','clock',1,0],
  ['tent','tent','returning',1,1],
  ['sunset','sunset','secret',1,1],
  ['bookStack','bookStack','career',1,2],
  ['rainbow','rainbow','variety',1,2],
  ['bell','bell','questsSet',1,0],
  ['kite','kite','quarters',1,1],
  ['switchback','switchback','variety',1,2],
  ['puzzle','puzzle','questsSet',1,1],
  ['snowglobe','snowglobe','calendarSet',1,2],
  ['firefly','firefly','clock',1,1],
  ['anchor','anchor','rhythm',1,2],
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
type Family=typeof families[number][0]
export type BadgeId = typeof catalog[number][0] | `${Family}-${number}`
export type Award = { id:BadgeId, version:number, family?:Family, witness?:number, atUnlock?:number, motif:typeof catalog[number][1]|Family, group:string, goal:number, tier:number, value:number, date?:number }
export type Week = { start:number, days:number[], xp:number, identity:string, total:number, awards:Award[] }
export const weeklyXP = [0,...scores.map((_,i)=>scores.slice(0,i+1).reduce((a,b)=>a+b,0))]

export function journal(data:Snapshot) {
  const prizes = new Map<BadgeId,Award>()
  for(const [id,motif,group,goal,tier] of catalog) prizes.set(id,{id,motif,group,goal,tier,value:0,version:1})
  for(const [family,group,goals] of families)for(const [tier,goal] of goals.entries()){
    const id:BadgeId=`${family}-${tier}`
    prizes.set(id,{id,family,motif:family,tier,group,value:0,goal,version:1})
  }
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
  const monthWeeks=new Set<number>(), monthDays=new Set<number>(), monthHours=new Set<number>(), monthSlots=new Set<number>()
  const quarterMonths=new Set<number>(), quarterDays=new Set<number>(), yearMonths=new Set<number>()
  const nights=new Set<number>(), repeats=new Map<number,number>(), camp=new Set<number>()
  const counts=new Map<Family,number>()
  let lastMonth=-1, lastQuarter=-1, lastYear=-1, campStart=-Infinity, echoWeek=-Infinity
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
    const date=stamp(day)
    function mark(id:BadgeId,value?:number) {
      const item=prizes.get(id)!
      item.value=value===undefined?item.value+1:Math.max(item.value,value)
      if(item.date===undefined && item.value>=item.goal && !(item.family && item.tier===3 && date<anniversary3)) {
        item.atUnlock=item.value
        item.witness=hour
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
    const year=date.getUTCFullYear()
    const month=year*12+date.getUTCMonth(), quarter=Math.floor(month/3), weekday=day-start
    const advance=(family:Family,add=0)=>{
      const value=(counts.get(family)??0)+add
      counts.set(family,value)
      for(let k=0;k<4;k++)mark(`${family}-${k}`,value)
    }
    if(month!==lastMonth){
      monthWeeks.clear();monthDays.clear();monthHours.clear();monthSlots.clear()
      lastMonth=month
    }
    if(quarter!==lastQuarter){quarterMonths.clear();quarterDays.clear();lastQuarter=quarter}
    if(year!==lastYear){yearMonths.clear();lastYear=year}
    const crosses=(set:Set<number>,n:number,goal:number)=>{
      const old=set.size
      set.add(n)
      return Number(old<goal && set.size===goal)
    }
    advance('odometer',1)
    advance('stampBook',Number(w.days.length<=3))
    advance('helm',crosses(monthWeeks,start,3))
    advance('compassRose',crosses(monthDays,weekday,3))
    advance('relay',crosses(quarterMonths,month,3))
    advance('mixTape',crosses(monthSlots,hour<9?0:hour>=18?2:1,3))
    const recurring=monthHours.has(hour)&&!monthHours.has(-1)
    if(recurring)monthHours.add(-1)
    monthHours.add(hour)
    advance('sundial',Number(recurring))
    const echo=echoWeek!==start&&!!history.get(start-7)?.days.includes(day-7)
    if(echo)echoWeek=start
    advance('echoDeck',Number(echo))
    if(echoWeek===start&&w.days.length>=2)mark('puzzle',1)
    advance('bridge',Number(day-w.days[0]!>=2 && (w.days.at(-2)??day)-w.days[0]!<2))
    if(first!==undefined){
      const initial=stamp(first)
      const elapsed=year-initial.getUTCFullYear()
      initial.setUTCFullYear(year)
      const anniversaries=elapsed-Number(date<initial)
      advance('rings',anniversaries-(counts.get('rings')??0))
      if(elapsed>0&&date.getUTCMonth()===stamp(first).getUTCMonth()&&date.getUTCDate()===stamp(first).getUTCDate())mark('snowglobe',1)
    }
    if(date.getUTCMonth()===0&&date.getUTCDate()===1)mark('confetti',1)
    if(date.getUTCMonth()===11&&date.getUTCDate()===25)mark('parcel',1)
    if(date.getUTCMonth()===11&&date.getUTCDate()===31)mark('lantern',1)
    if(date.getUTCDate()===13&&weekday===4)mark('clover',1)
    if(weekday>=5&&hour>=12&&hour<14)mark('hourglass',1)
    if(weekday>=5&&w.days.length===1)mark('bell',1)
    if(previous!==undefined && day-previous>=14){
      campStart=day;camp.clear()
      if(hour>=18&&records[i-1]!.hour<9)mark('sunset',1)
    }
    if(day-campStart<28&&crosses(camp,start,3))mark('tent',1)
    if(crosses(yearMonths,month,12))mark('bookStack',1)
    if(crosses(quarterDays,weekday,7))mark('rainbow',1)
    if(w.days.length>1&&stamp(w.days[0]!).getUTCMonth()!==date.getUTCMonth()&&date.getUTCMonth()%3===0)mark('kite',1)
    if(i>=35&&identity!=='freestyle'&&identity===records[i-24]?.identity&&records[i-12]?.identity!=='freestyle'&&records[i-12]?.identity!==identity)mark('switchback',1)
    if(hour>=18&&crosses(nights,weekday,5))mark('firefly',1)
    repeats.set(weekday,(repeats.get(weekday)??0)+1)
    if(repeats.get(weekday)===24)mark('anchor',1)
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
  const collected=earned.filter(a=>!a.family||earned.findLastIndex(b=>b.family===a.family&&b.tier>a.tier)<0).sort((a,b)=>b.date!-a.date!)
  const current=monday(data.today)
  const next=upcoming.filter(a=>!a.family||a.tier===0||prizes.get(`${a.family}-${a.tier-1}`)?.date!==undefined)
  return {awards,earned,collected,upcoming:next,history,current,first}
}
export type Journal=ReturnType<typeof journal>
