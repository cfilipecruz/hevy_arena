// Only the Worker and rule tests load this catalog.
import {monday,stamp,type Snapshot} from '../src/journal'

export const privateCatalog=[
  ['clover','clover','secret',1,1],
  ['sunset','sunset','secret',1,1],
  ['weekendReturn','slipper','secret',1,1],
  ['split','toast','secret',1,0],
  ['turn','rocket','secret',1,0],
  ['ticket','ghost','secret',1,2],
  ['dynasty','dragon','secret',4,3],
  ['leap','frog','secret',1,2],
  ['bookend','doors','secret',1,1],
  ['bingo','grid','secret',12,2],
] as const

export function privateRules(records:Snapshot['calendar']){
  const months=new Set<number>(), openings=new Set<number>()
  const years=new Map<number,number>()
  let early=false,late=false
  return ({day,hour}:Snapshot['calendar'][number],i:number,start:number,date:Date,
    mark:(id:typeof privateCatalog[number][0],value?:number)=>void,anniversary3:Date)=>{
    const previous=records[i-1]?.day
    const year=date.getUTCFullYear(),weekday=day-start
    early ||= hour<9
    late ||= hour>=18
    months.add(date.getUTCMonth())
    if(date.getUTCDate()===1)openings.add(day)
    if(previous===undefined||monday(previous)!==start)years.set(year,(years.get(year)??0)+1)
    if(date.getUTCDate()===13&&weekday===4)mark('clover',1)
    if(previous!==undefined && day-previous>=14 && hour>=18&&records[i-1]!.hour<9)mark('sunset',1)
    if(early && late) mark('split',1)
    if(previous!==undefined && stamp(previous).getUTCFullYear()!==year && day-previous<=14) mark('turn',1)
    if(date>=anniversary3) mark('dynasty',[...years.values()].filter(count=>count>=36).length)
    mark('bingo',months.size)
    if(date.getUTCMonth()===1 && date.getUTCDate()===29) mark('leap')
    if(stamp(day+1).getUTCDate()===1 && openings.has(day-date.getUTCDate()+1)) mark('bookend')
    if(previous!==undefined && day-previous>=14 && day-start>=5 && previous-monday(previous)<5) mark('weekendReturn',1)
    if(previous!==undefined && day-previous>=180 && date.getUTCDay()===stamp(previous).getUTCDay()) mark('ticket',1)
  }
}
