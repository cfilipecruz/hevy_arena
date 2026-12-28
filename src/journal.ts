import {privateCatalog,privateRules} from '../worker/privateMedals'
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
  ...privateCatalog,
  ['festival','festival','eventSet',1,1],
  ['constellation','constellation','eventSet',1,2],
  ['metronome','metronome','eventSet',1,1],
  ['shoes','shoes','eventSet',1,2],
  ['hammock','hammock','eventSet',1,1],
  ['megaphone','megaphone','eventSet',1,0],
  ['postcard','postcard','eventSet',1,1],
  ['film','film','eventSet',1,2],
  ['yinyang','yinyang','eventSet',1,1],
  ['cakeSlice','cakeSlice','eventSet',1,1],
  ['chess','chess','eventSet',1,2],
  ['carousel','carousel','eventSet',1,2],
  ['origami','origami','eventSet',1,1],
  ['confetti','confetti','calendarSet',1,1],
  ['parcel','parcel','calendarSet',1,1],
  ['lantern','lantern','calendarSet',1,1],
  ['hourglass','hourglass','clock',1,0],
  ['tent','tent','returning',1,1],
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
  ['nap','bear','secret',1,1],
  ['round','planet','secret',3,1],
  ['rerun','cassette','secret',3,2],
] as const
type Family=typeof families[number][0]
export type BadgeId = typeof catalog[number][0] | `${Family}-${number}`
export type Award = { id:BadgeId, version:number, family?:Family, witness?:number, atUnlock?:number, motif:typeof catalog[number][1]|Family, group:string, goal:number, tier:number, value:number, date?:number }
const paths:BadgeId[][]=[
  ['debut','double','ten','century'],
  ['month','season','year','keeper']
]
export const illustratedBy=(award:Award)=>paths.find(path=>path.includes(award.id))

export type Week = { start:number, days:number[], xp:number, identity:string, total:number, awards:Award[] }
export const weeklyXP = [0,...scores.map((_,i)=>scores.slice(0,i+1).reduce((a,b)=>a+b,0))]

export function eventFor(book:{history:Map<number,Week>},start:number) {
  const prior=new Set([1,2,3,4].flatMap(n=>book.history.get(start-7*n)?.days.map(day=>day-start+7*n)??[]))
  const days=book.history.get(start)?.days??[]
  const themes=['ticket','mirrorWeek','pause','wild'] as const
  const slot=Math.floor((start+3)/7)
  const kind=themes[((slot%4)+4)%4]!
  const key=(!prior.size || (kind==='wild'&&prior.size===7))?'ticket':kind
  const hits=days.find(day=>key==='ticket'||(key==='pause'?day-days[0]!>=2:
    key==='mirrorWeek'?prior.has(day-start):!prior.has(day-start)))
  return {key,start,hits,prior:[...prior].sort(),days}
}
export function journal(data:Snapshot, discoveries:Award[]=[]) {
  const check=privateRules(data.calendar)
  const prizes = new Map<BadgeId,Award>()
  for(const [id,motif,group,goal,tier] of catalog) prizes.set(id,{id,motif,group,goal,tier,value:0,version:1})
  for(const [family,group,goals] of families)for(const [tier,goal] of goals.entries()){
    const id:BadgeId=`${family}-${tier}`
    prizes.set(id,{id,family,motif:family,tier,group,value:0,goal,version:1})
  }
  const history = new Map<number,Week>()
  const weekdays = new Set<number>(), hours = new Map<number,number>()
  const shifts = new Map<number,Set<string>>()
  // Each repeatable condition contributes once per active week. The
  // original evaluator supplies both the unlock date and the later evidence.
  const repeatsByMedal=new Map<BadgeId,Map<number,number>>()
  const records = data.calendar
  const first = records[0]?.day
  const periods=new Map<number,number>()
  const birthdays=new Map<number,number>()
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
  const designs=new Set<string>(), seasonTypes=new Map<number,Set<string>>(), seasons=new Map<number,Set<number>>()
  const matches=new Map<number,number>(), wild=new Set<number>(), opening=new Set<string>(), stickerDays=new Set<number>()
  const dawn=new Set<string>(), evening=new Set<string>()
  let changedWeek=-Infinity
  let returnWeek:number|undefined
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
      if(value===undefined&&!item.family){
        let dates=repeatsByMedal.get(id)
        if(!dates)repeatsByMedal.set(id,dates=new Map())
        if(!dates.has(start))dates.set(start,day)
      }
      item.value=value===undefined?item.value+1:Math.max(item.value,value)
      if(item.date===undefined && item.value>=item.goal && !(item.family && item.tier===3 && date<anniversary3)) {
        item.atUnlock=item.value
        item.witness=hour
        item.date=day
        w.awards.push(item)
      }
    }
    check?.(records[i]!,i,start,date,mark,anniversary3)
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
    if(weekday>=5&&hour>=12&&hour<14)mark('hourglass',1)
    if(weekday>=5&&w.days.length===1)mark('bell',1)
    if(previous!==undefined && day-previous>=14){
      campStart=day;camp.clear()
    }
    if(day-campStart<28&&crosses(camp,start,3))mark('tent',1)
    if(crosses(yearMonths,month,12))mark('bookStack',1)
    if(crosses(quarterDays,weekday,7))mark('rainbow',1)
    if(w.days.length>1&&stamp(w.days[0]!).getUTCMonth()!==date.getUTCMonth()&&date.getUTCMonth()%3===0)mark('kite',1)
    if(i>=35&&identity!=='freestyle'&&identity===records[i-24]?.identity&&records[i-12]?.identity!=='freestyle'&&records[i-12]?.identity!==identity)mark('switchback',1)
    if(hour>=18&&crosses(nights,weekday,5))mark('firefly',1)
    repeats.set(weekday,(repeats.get(weekday)??0)+1)
    if(repeats.get(weekday)===24)mark('anchor',1)
    // Only the first successful day can earn a given week's sticker.
    if(i>=12&&identity!==records[i-1]?.identity)changedWeek=start
    const event=eventFor({history},start)
    if(event.hits!==undefined&&changedWeek===start)mark('origami',1)
    if(event.hits===day){
      const mondayDate=stamp(start),seasonYear=mondayDate.getUTCFullYear()
      const season=seasonYear*4+Math.floor(mondayDate.getUTCMonth()/3)
      const types=seasonTypes.get(season)??new Set<string>()
      const won=seasons.get(seasonYear)??new Set<number>()
      const key=event.key
      designs.add(key);types.add(key);seasonTypes.set(season,types)
      if(types.size>=3)won.add(season)
      seasons.set(seasonYear,won)
      if(designs.size===4)mark('festival',1)
      if(types.size===4)mark('constellation',1)
      if(won.size===4)mark('film',1)
      if(key==='mirrorWeek'){
        matches.set(weekday,(matches.get(weekday)??0)+1)
        if(matches.get(weekday)===4)mark('metronome',1)
      }
      if(key==='wild'&&crosses(wild,weekday,3))mark('shoes',1)
      if(key==='pause'&&w.days.length===2&&day-w.days[0]!>=4)mark('hammock',1)
      if(key==='ticket'&&!event.prior.length&&i>0)mark('megaphone',1)
      if(mondayDate.getUTCMonth()!==date.getUTCMonth())mark('postcard',1)
      if(hour<9)dawn.add(key)
      if(hour>=18)evening.add(key)
      if(dawn.has(key)&&evening.has(key))mark('yinyang',1)
      if(w.days.length===1)opening.add(key)
      if(opening.size>=3)mark('chess',1)
      if(crosses(stickerDays,weekday,7))mark('carousel',1)
      if(first!==undefined){
        const birthday=stamp(first)
        for(const y of [seasonYear,stamp(start+6).getUTCFullYear()]){
          if(y<=stamp(first).getUTCFullYear())continue
          birthday.setUTCFullYear(y,stamp(first).getUTCMonth(),stamp(first).getUTCDate())
          if(monday(birthday.getTime()/86400000)===start)mark('cakeSlice',1)
        }
      }
    }
    activeMonths.add(year*12+date.getUTCMonth())
    if(date>=anniversary5) mark('museum',activeMonths.size)
    const slot=date.getUTCMonth()*100+date.getUTCDate()
    birthdays.set(slot,(birthdays.get(slot)??0)+1)
    mark('rerun',birthdays.get(slot))
    if(w.days.length===1) {
      // Credit each week to the year of its first eligible day.
      if(returnWeek!==undefined && start===returnWeek+7) mark('nap',1)
      periods.set(start,hour<9?0:hour>=18?2:1)
      if([0,7,14].every(offset=>history.has(start-offset))) {
        const phases=[0,7,14].map(offset=>periods.get(start-offset))
        if(new Set(phases).size===3) mark('round',3)
      }
    }
    if(date>=anniversary3) {
      mark('keeper',history.size)
    } else {
      prizes.get('keeper')!.value=history.size
    }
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
      returnWeek=start
      mark('encore')
      comeback=day
      if(day-previous>=90) mark('archivist')
    }
    const before=records[i-12]?.identity
    if(i>=23 && identity!=='freestyle' && before!=='freestyle' && before!==identity) mark('plot',1)
    previous=day
  }
  for(const award of discoveries){
    if(award.date===undefined||prizes.has(award.id))continue
    const w=history.get(monday(award.date))
    if(!w?.days.includes(award.date))continue
    prizes.set(award.id,award)
    w.awards.push(award)
  }
  const awards=[...prizes.values()]
  const earned=awards.filter(a=>a.date!==undefined).sort((a,b)=>b.date!-a.date!)
  const upcoming=awards.filter(a=>a.date===undefined && a.group!=='secret').sort((a,b)=>b.value/b.goal-a.value/a.goal)
  // The ledger and certificate evaluator retain every original stage.
  // The collection counter counts each illustrated path exactly once.
  const collected=earned.filter(a=>{
    const route=illustratedBy(a)
    if(route){
      const next=route[route.indexOf(a.id)+1]
      return !next||prizes.get(next)?.date===undefined
    }
    return !a.family||prizes.get(`${a.family}-${a.tier+1}`)?.date===undefined
  })
  const current=monday(data.today)
  const next=upcoming.filter(a=>{
    const route=illustratedBy(a)
    if(route){
      const previous=route[route.indexOf(a.id)-1]
      return !previous||prizes.get(previous)?.date!==undefined
    }
    return !a.family||a.tier===0||prizes.get(`${a.family}-${a.tier-1}`)?.date!==undefined
  })
  return {awards,repeatsByMedal,earned,collected,upcoming:next,history,current,first,today:data.today}
}
export type Journal=ReturnType<typeof journal>
