import { score } from './lab/progression'

function local(date:Date) {
  const day = [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
  return {day,hour:date.getHours()}
}

export function portrait(times:number[], now = new Date()) {
  const starts = times.filter(ms=>Number.isSafeInteger(ms) && ms > 0 && ms <= now.getTime())
  return score(starts.map(ms=>local(new Date(ms))),local(now).day)
}

export const examples = ['dawn','night','weekend','freestyle','new','empty','daylight','veteran'] as const
export function sample(index:number) {
  const name = examples[index]
  if(name==='veteran') return portrait(Array.from({length:224},(_,i)=>
    new Date(2026,2,23-7*i,[7,12,19][i%3]).getTime()),new Date(2026,2,29,23))
  const starts:number[] = []
  const count = name==='empty'?0:name==='new'?2:24
  for(let i=0;i<count;i++) {
    const day = 5 + Math.floor(i/2)*7 + (name==='weekend'?5+i%2:3*(i%2))
    const hour = name==='daylight'?(i===23?19:10+i%6):name==='freestyle'?[7,12,16,19][i%4]!:name==='dawn'?7:name==='night' && i%6!==0?19:12
    starts.push(new Date(2026,0,day,hour).getTime())
  }
  return portrait(starts,new Date(2026,2,29,23))
}
