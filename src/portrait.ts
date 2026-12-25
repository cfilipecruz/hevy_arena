import { monday,stamp } from './journal'
import { score } from './lab/progression'

export function trainingZone(){
  try{
    const zone=localStorage.getItem('arena.zone')
    if(zone)return new Intl.DateTimeFormat('en',{timeZone:zone}).resolvedOptions().timeZone
  }catch{ /* fall back to the device */ }
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

export function localStart(zone:string){
  const calendar=new Intl.DateTimeFormat('sv-SE',{
    timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'
  })
  return (ms:number)=>{
    const value=calendar.format(ms)
    return {day:value.slice(0,10),hour:Number(value.slice(-2))}
  }
}

export function portrait(times:number[], now = new Date(),zone=Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const local=localStart(zone)
  const starts = times.filter(ms=>Number.isSafeInteger(ms) && ms > 0 && ms <= now.getTime())
  return score(starts.map(local),local(now.getTime()).day)
}

export const examples = ['dawn','night','weekend','freestyle','new','empty','daylight','veteran'] as const
export function sample(index:number) {
  const name = examples[index]
  if(name==='veteran') return portrait(Array.from({length:280},(_,i)=>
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

// Rehearse a whole week without writing anything or changing the base sample.
export function rehearse(sample:ReturnType<typeof portrait>,step:number){
  const start=monday(sample.today)
  const date=(day:number)=>stamp(day).toISOString().slice(0,10)
  const before=sample.calendar.filter(d=>d.day<start).map(d=>({day:date(d.day),hour:d.hour}))
  const practice=[0,3,5].slice(0,step).map(offset=>({day:date(start+offset),hour:before.at(-1)?.hour??9}))
  return score([...before,...practice],practice.at(-1)?.day??date(start))
}
