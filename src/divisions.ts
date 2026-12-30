export const quarter=(day:number)=>{
  const date=new Date(day*86400000)
  return date.getUTCFullYear()*4+Math.floor(date.getUTCMonth()/3)
}


export type SeasonRecord=ReturnType<typeof privateSeasons>[number]

export function placement(row:SeasonRecord,rows:SeasonRecord[]){
  const active=rows.filter(other=>other.points>0)
  return {place:1+active.filter(other=>other.points>row.points).length,
    tied:active.filter(other=>other.points===row.points).length,total:active.length}
}

export function seasonalRecords(book:{history:Map<number,{days:number[]}>,current:number}){
  return privateSeasons([...book.history].filter(([,week])=>week.days.length>0).map(([monday])=>monday),book.current)
}
export const divisions=['bronze','silver','gold','legendary'] as const

// One record per eligible Monday from the settled journal. Replay all periods
// so a corrected week also changes later placements. No separate XP writes.
export function privateSeasons(history:Iterable<number>,today:number){
  const current=quarter(today)
  const periods=new Map<number,Set<number>>()
  for(const start of history){
    if(start>today)continue
    const key=quarter(start)
    const weeks=periods.get(key)??new Set<number>()
    weeks.add(start)
    periods.set(key,weeks)
  }
  let tier=0
  let rested=false
  const records=[]
  for(let key=Math.min(...periods.keys(),current);key<=current;key++){
    const weeks=[...(periods.get(key)??[])].sort((a,b)=>a-b)
    const points=Math.min(8,weeks.length)*10
    const next=points>=60?Math.min(divisions.length-1,tier+1):
      points>0&&points<30&&!rested?Math.max(0,tier-1):tier
    records.push({key,weeks,points,tier,next,returning:rested&&points>0,closed:key<current})
    tier=next
    rested=points===0
  }
  return records
}
