type Effort = { warmup?: boolean, reps?: number, seconds?: number, meters?: number }
export type Activity = { id: string, day: string, hour: number, sets: Effort[], deleted?: boolean }

const dateIndex = (day: string) => {
  const ms = Date.parse(day + 'T00:00:00Z')
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === day ? ms / 86400000 : NaN
}
const week = (index: number) => Math.floor((index + 3) / 7)
export const scores = [100, 25, 10]
export const threshold = (level: number) => 25 * (level - 1) * (level + 2)
export const ranks=[['rookie',1],['spotter',2],['regular',4],['paceSetter',6],['veteran',8],['rackKeeper',10],['icon',13],
  ['platePilot',16],['ironPoet',20],['pressChief',24],['steelSage',29],['foundry',35]] as const
export const rankFor=(level:number)=>ranks.findLast(([,minimum])=>level>=minimum)?.[0]??'rookie'
const milestones = [
  ['debut', 'days', 1], ['double', 'days', 2], ['ten', 'days', 10],
  ['month', 'weeks', 4], ['season', 'weeks', 12], ['encore', 'returns', 1],
  ['year', 'weeks', 52], ['century', 'days', 100],
] as const
const missions = [['check-in', 1], ['second-act', 2], ['triple', 3]] as const
const patterns = [
  ['dawn', (h: number, _d: number) => h < 9],
  ['night', (h: number, _d: number) => h >= 18],
  ['weekend', (_h: number, d: number) => d - week(d) * 7 + 3 >= 5],
  ['daylight', (h:number)=> h>=9 && h<18],
] as const

// Ordered snapshots. Day and hour are normalized to the same user timezone.
export function evaluate(events: Activity[], today: string) {
  const now = dateIndex(today)
  if (!Number.isFinite(now)) throw new Error('Invalid local day')
  const latest = new Map(events.map(event => [event.id, event]))
  const eligible = []
  for (const event of latest.values()) {
    const d = dateIndex(event.day)
    if (!event.id.trim() || event.deleted || !(d <= now) || !Number.isInteger(event.hour)
      || event.hour < 0 || event.hour > 23) continue
    if (!event.sets.some(set => !set.warmup && [set.reps, set.seconds, set.meters]
      .some(n => n !== undefined && Number.isFinite(n) && n > 0))) continue
    eligible.push({day:event.day,hour:event.hour})
  }
  return score(eligible, today)
}

export function score(eligible: {day:string, hour:number}[], today:string) {
  const now = dateIndex(today)
  if (!Number.isFinite(now)) throw new Error('Invalid local day')
  const days = new Map<number, number>()
  let sessions = 0
  for (const {day,hour} of eligible) {
    const d = dateIndex(day)
    if (!(d <= now) || !Number.isInteger(hour) || hour < 0 || hour > 23) continue
    sessions++
    days.set(d, Math.min(hour, days.get(d) ?? 24))
  }
  const sorted = [...days.keys()].sort((a,b) => a-b)
  const weeks = new Map<number, number>()
  let xp = 0, returns = 0
  for (const [i, d] of sorted.entries()) {
    const count = weeks.get(week(d)) ?? 0
    xp += scores[count] ?? 0
    weeks.set(week(d), count + 1)
    if (i && d - sorted[i-1]! >= 14) returns++
  }
  let level = 1
  while (xp >= threshold(level + 1)) level++
  const facts = { days: days.size, weeks: weeks.size, returns }
  function classify(recent:number[]) {
  const evidence = patterns.map(([id, test]) => ({
    id, matches: recent.filter(d => test(days.get(d)!, d)).length,
  }))
  const best = [...evidence].sort((a,b) => b.matches - a.matches)[0]!
  const personality = recent.length < 4 ? 'forming' :
    best.matches * 3 >= recent.length * 2 ? best.id : 'freestyle'
  return {personality,evidence,matches:personality===best.id?best.matches:0,sample:recent.length}
  }
  const calendar=sorted.map((day,i)=>({day,hour:days.get(day)!,identity:classify(sorted.slice(Math.max(0,i-11),i+1)).personality}))
  // Compare equal windows, including today. A sparse start is not a comeback.
  const current=sorted.filter(day=>day>now-28)
  const prior=sorted.filter(day=>day>now-56&&day<=now-28)
  const active=new Set(current.map(d=>Math.floor((now-d)/7))).size
  const returning=current.length>0&&sorted.some(d=>d<=now-28)&&current[0]!-sorted[sorted.length-current.length-1]!>=28
  const rhythm=returning?'backIn':active===4?'steadyPace':current.length===0?'pastPace':
    prior.length&&current.length>=prior.length+3?'newPace':'flexPace'
  const pace={rhythm,active,recent:current.length,previous:prior.length,
    afternoon:sorted.slice(-12).filter(d=>days.get(d)!>=14&&days.get(d)!<18).length,
    previousIdentity:classify(sorted.slice(-24,-12)).personality}
  const thisWeek = weeks.get(week(now)) ?? 0
  return {
    ...facts, pace, calendar, today:now, ...classify(sorted.slice(-12)), credits:scores.map((value,i)=>({value,count:[...weeks.values()].filter(days=>days>i).length})), sessions, xp, level, floor: threshold(level), next: threshold(level+1),
    rank: rankFor(level),
    achievements: milestones.filter(([,key,target]) => facts[key] >= target).map(([id]) => id),
    missions: missions.map(([id,target]) => ({id,target,progress: Math.min(target,thisWeek)})),
  }
}
