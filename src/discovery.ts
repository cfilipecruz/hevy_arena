import { monday, stamp, type Journal } from './journal'

export const lifts = ['press','row','squat'] as const
export type Lift = typeof lifts[number]
export type SetFact = {lift:Lift, day:number, kg:number, reps:number}

// Fixed-load examples are independent of provider data.
export function sampleSets(days:number[]):SetFact[]{
  return days.flatMap((day,i)=>{
    const rows:SetFact[]=[{lift:'press',day,kg:35+5*Math.floor(i/6),reps:6+i%3}]
    if(i%2===0) rows.push({lift:'row',day,kg:30,reps:10})
    if(i<10) rows.push({lift:'squat',day,kg:50,reps:5+i%2})
    return rows
  })
}

export function exercises(sets:SetFact[],today:number){
  return lifts.flatMap(lift=>{
    const best=new Map<number,SetFact>()
    for(const set of sets){
      if(set.lift!==lift||set.day>today||!Number.isFinite(set.kg)||set.kg<=0||
        !Number.isInteger(set.reps)||set.reps<=0)continue
      const old=best.get(set.day)
      if(!old||set.kg>old.kg||(set.kg===old.kg&&set.reps>old.reps))best.set(set.day,set)
    }
    const log=[...best.values()].sort((a,b)=>a.day-b.day)
    const last=log.at(-1)
    if(!last)return []
    let record=log[0]!, improvements=0
    for(const entry of log){
      if(entry.kg>record.kg||(entry.kg===record.kg&&entry.reps>record.reps)){
        record=entry
        improvements++
      }
    }
    const recent=log.slice(-3)
    const trend:'early'|'steady'|'rising'|'mixed'=recent.length<3?'early':recent.every(x=>x.kg===last.kg&&x.reps===last.reps)
      ?'steady':record===last?'rising':'mixed'
    return [{lift,log,record,improvements,trend,quiet:today-last.day>=28}]
  }).sort((a,b)=>b.log.length-a.log.length)
}

export function seasonId(start:number){
  const date=stamp(start)
  return date.getUTCFullYear()*4+Math.floor(date.getUTCMonth()/3)
}
export const divisions=['bronze','silver','gold','legend'] as const

// Count active Mondays once. Empty quarters preserve placement.
export function seasons(book:Journal){
  const counts=new Map<number,number>()
  for(const week of book.history.values()){
    const id=seasonId(week.start)
    counts.set(id,(counts.get(id)??0)+1)
  }
  const now=seasonId(book.current)
  let division=0
  const archive=[]
  for(let id=Math.min(now,seasonId(monday(book.first??book.current)));id<=now;id++){
    const active=counts.get(id)??0
    const placement=division
    const credit=placement>0?1:0
    const target=6+placement-credit
    if(id<now){
      if(active>=target)division=Math.min(3,placement+1)
      else if(active>0&&active<3)division=Math.max(0,placement-1)
    }
    archive.push({id,active,placement,division,target,credit})
  }
  return archive.reverse()
}

export const themes=['lime','ember','ice'] as const
export const objectives=['attendance',...lifts] as const
export const accountObjectives=['attendance','weekdays','weekendDays'] as const
export type Objective=typeof objectives[number]|typeof accountObjectives[number]

export function creditedDays(book:Journal,start:number,objective:Objective){
  const days=book.history.get(start)?.days??[]
  if(objective==='weekdays')return days.filter(day=>day-start<5)
  if(objective==='weekendDays')return days.filter(day=>day-start>=5)
  return days
}
export type Attempt={start:number,goal:number,objective:Objective,source?:number}
export function countFor(book:Journal,sets:SetFact[],start:number,objective:Objective){
  if(objective==='attendance'||objective==='weekdays'||objective==='weekendDays')return creditedDays(book,start,objective).length
  return new Set(sets.filter(set=>set.lift===objective&&monday(set.day)===start).map(set=>set.day)).size
}

export function suggested(book:Journal,sets:SetFact[],start:number,objective:Objective){
  const previous=[1,2,3,4].map(n=>countFor(book,sets,start-7*n,objective)).sort((a,b)=>a-b)
  return Math.max(1,Math.min(objective==='weekendDays'?2:3,previous[1]!))
}
