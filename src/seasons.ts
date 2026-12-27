import {stamp,type Journal} from './journal'

export const divisions=[['chalkFloor',0],['castIron',20],['brassClub',45],['chromeCrew',75],['afterglow',105]] as const
export const themes=['ignition','superBloom','highTide','lastLight'] as const
export const emblems=['rocket','clover','lifeboat','lantern'] as const
export function quarter(start:number){
  const at=stamp(start)
  return 4*at.getUTCFullYear()+Math.floor(at.getUTCMonth()/3)
}
function firstMonday(id:number){
  const first=Date.UTC(Math.floor(id/4),id%4*3,1)/86400000
  return first+(7-(first+3)%7)%7
}

// Each entry is one distinct Monday in the selected season, with at most one bonus.
export function standing(entries:Set<number>,current:number){
  const id=quarter(current)
  const start=firstMonday(id), end=firstMonday(id+1)-1
  let weeks=0,last:number|undefined
  for(let week=start;week<=current;week+=7){
    if(!entries.has(week))continue
    weeks++;last=week
  }
  const pairs=Math.floor(weeks/2)
  const points=weeks*10+pairs*2
  const index=divisions.findLastIndex(([,goal])=>points>=goal)
  const inactive=last!==undefined&&current-last>=28
  return {id,start,end,theme:themes[id%4]!,motif:emblems[id%4]!,weeks,pairs,points,inactive,
    division:divisions[index]![0],next:divisions[index+1],index}
}

export function seasons(book:Journal){
  const entries=new Set<number>()
  const archive=new Set<number>()
  for(const start of book.history.keys()){
    entries.add(start)
    if(quarter(start)<quarter(book.current))archive.add(quarter(start))
  }
  const now=standing(entries,book.current)
  const past=[...archive].sort((a,b)=>b-a).map(id=>standing(entries,firstMonday(id+1)-7))
  const prior=past[0]
  const returning=prior?.id===now.id-1 && prior.index>=3 && !prior.inactive
  const placed=returning && now.weeks===1 && !now.inactive
  const editions=[now,...past].filter(row=>row.weeks>=8)
  return {now,past,placed,editions}
}

// A fixed fictional season. No journal, identity or real score enters this function.
export function exhibition(friends:boolean,joined:boolean){
  const start=firstMonday(2026*4)
  const players=[['Pip',8],['Comet',6],['Pogo',4],['Pixel',9],['Orbit',7],['Pebble',2]] as const
  const rows=players.slice(0,friends?3:6).map(([name,n])=>{
    const weeks=n+Number(joined&&name==='Pogo')
    const entries=new Set(Array.from({length:weeks},(_,i)=>start+7*(9-i)))
    return {name,...standing(entries,start+63)}
  }).sort((a,b)=>b.points-a.points)
  return {rows,team:rows.filter(r=>r.name==='Pogo'||r.name==='Comet').reduce((n,r)=>n+r.weeks,0)}
}
