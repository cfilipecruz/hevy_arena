import { score } from './lab/progression'

// Use named parts rather than locale-dependent punctuation or component order.
export function trainingClock(zone:string) {
  const format=new Intl.DateTimeFormat('en-GB',{
    timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',
    month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'
  })
  return (time:number)=>{
    const parts=format.formatToParts(time)
    const field=(type:'year'|'month'|'day'|'hour')=>parts.find(p=>p.type===type)!.value
    return {day:[field('year'),field('month'),field('day')].join('-'),hour:Number(field('hour'))}
  }
}

export function localCalendar(times:number[],zone:string,now:number) {
  const local=trainingClock(zone)
  const eligible=times.filter(ms=>Number.isSafeInteger(ms)&&ms>0&&ms<=now)
  const starts=eligible.map(local)
  return {data:score(starts,local(now).day),eligible,starts}
}
