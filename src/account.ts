import {score} from './lab/progression'
import {calendar} from './questPlan'
import {eventFor,journal,type Journal,monday} from './journal'
import {seasons,themes,creditedDays,accountObjectives,type Attempt} from './discovery'

// Calendar lock keeps weekly targets and seasons consistent on different devices.
export function accountPortrait(starts:number[],zone:string,now:number){
  const calendar=new Intl.DateTimeFormat('sv-SE',{
    timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'
  })
  function local(time:number){
    const value=calendar.format(time)
    return {day:value.slice(0,10),hour:Number(value.slice(-2))}
  }
  return score(starts.filter(ms=>Number.isSafeInteger(ms)&&ms>0&&ms<=now).map(local),local(now).day)
}

export const flags=['guided','direct','weeklyCard','versus','events','rankPath','locker'] as const
export type Preference='theme'|'title'|'pin'|'period'|'guided'|'slot'|'showcase'|'seen'|'aim'|'reaction'
export function initialProgress(){
  return {
    theme:'lime',title:'rookie',pin:'none',period:null as number|null,
    guided:null as boolean|null,showcase:['','','',''],seen:[] as string[],
    reactions:{} as Record<number,string>,
    aim:null as {week:number,goal:number,from?:number}|null,
    attempts:[] as Attempt[]
  }
}
export type Progress=ReturnType<typeof initialProgress>
export type Projection=ReturnType<typeof project>
export type AccountView={version:number,zone:string,state:Progress,evidence:Projection}
export type AccountControls={
  view:AccountView
  set:(field:Preference,value:unknown)=>void
  target:(attempt:Attempt)=>void
}

export function project(book:Journal,level:number,state:Progress){
  const completed=state.attempts.map(a=>{
    const days=creditedDays(book,a.start,a.objective)
    return {...a,count:days.length,completed:days[a.goal-1]??null}
  })
  const wins=completed.filter(a=>a.completed!==null)
  const archive=seasons(book)
  const passes=archive.filter(q=>q.active>=4).map(q=>q.id)
  const designs=new Set([...book.history.keys()].map(start=>eventFor(book,start))
    .filter(event=>event.hits!==undefined).map(event=>event.key))
  const titles=['rookie']
  const pins=['none']
  if(level>=2)titles.push('regular')
  if(wins.length) pins.push('stamp')
  if(wins.length>=2) titles.push('coach')
  if(designs.size===4)pins.push('rotation')
  if(passes.length)pins.push('ticket')
  const colours=themes.slice(0,level>=4?3:level>=2?2:1)
  const ranks=['rookie','regular','veteran','icon'].filter((_,i)=>level>=[1,4,8,13][i]!)
  const medals=book.earned.map(m=>m.id)
  return {completed,archive,passes,titles,pins,colours,ranks,medals,level}
}

export function correct(state:Progress,facts:Projection):Progress{
  const {titles,pins,colours,passes,ranks,medals}=facts
  return {...state,
    theme:colours.some(key=>key===state.theme)?state.theme:'lime',
    title:titles.includes(state.title)?state.title:'rookie',
    pin:pins.includes(state.pin)?state.pin:'none',
    period:state.period!==null&&passes.includes(state.period)?state.period:passes[0]??null,
    showcase:state.showcase.map((key,i)=>medals.some(id=>id===key)||(!i&&ranks.includes(key))?key:'')
  }
}

// A profile mutation is a command, never an uploaded score, completion or entitlement.
export function applyProgress(state:Progress,book:Journal|undefined,action:Record<string,unknown>):Progress|null{
  const {field,value}=action
  if(field==='reaction'){
    if(!book)return null
    if(!value||typeof value!=='object')return null
    const {start,id}=value as Record<string,unknown>
    if(typeof start!=='number'||!book.history.has(start)||typeof id!=='string'||
      !['','applause','grit','surprise'].includes(id))return null
    const reactions={...state.reactions}
    if(id)reactions[start]=id
    else delete reactions[start]
    return {...state,reactions}
  }
  if(field==='aim'){
    if(!book)return null
    if(value===null)return {...state,aim:null}
    if(!value||typeof value!=='object')return null
    const {week,goal,from}=value as Record<string,unknown>
    if(week!==book.current||typeof goal!=='number'||!Number.isInteger(goal)||goal<1||
      goal>calendar(book).ceiling)return null
    if(from!==undefined&&(typeof from!=='number'||from>=week||!book.history.has(from)||
      Math.min(3,book.history.get(from)!.days.length)!==goal))return null
    return {...state,aim:{week,goal,from}}
  }
  if(field==='challenge'){
    if(!book)return null
    const {start,goal,objective,source}=action
    if(source!==undefined){
      if(typeof source!=='number'||start!==book.current||source>=book.current)return null
      const previous=state.attempts.find(a=>a.start===source)
      if(!previous||previous.goal!==goal||previous.objective!==objective)return null
    }
    if(!accountObjectives.some(key=>key===objective)||typeof start!=='number'||!Number.isSafeInteger(start)||
        monday(start)!==start||!(start===book.current||book.history.has(start))||
        typeof goal!=='number'||!Number.isInteger(goal)||goal<1||goal>(objective==='weekendDays'?2:3))return null
    const old=state.attempts.find(a=>a.start===start)
    if(start!==book.current&&old)return null
    if(old&&creditedDays(book,start,old.objective).length>=old.goal)return null
    const attempts:Attempt[]=[{start,goal,source,objective:objective as Attempt['objective']},...state.attempts.filter(a=>a.start!==start)]
    if(attempts.length>520)return null
    return {...state,attempts}
  }
  if(field==='seen'&&typeof value==='string'&&flags.some(k=>k===value)){
    const seen=state.seen.filter(k=>!['guided','direct'].includes(value)||!['guided','direct'].includes(k))
    return {...state,seen:[...new Set([...seen,value])]}
  }
  if(field==='guided'&&typeof value==='boolean')return {...state,guided:value}
  // Apply queued edits to the latest committed profile, not a stale browser array.
  if(field==='slot'&&value&&typeof value==='object'){
    const {index,id}=value as Record<string,unknown>
    if(typeof index!=='number'||!Number.isInteger(index)||index<0||index>=4||
       typeof id!=='string'||id.length>80)return null
    const showcase=state.showcase.map((item,i)=>{
      if(i===index)return id
      return index>0&&i>0&&item===id?'':item
    })
    return {...state,showcase}
  }
  if(field==='showcase'&&Array.isArray(value)&&value.length===4&&
    value.every(x=>typeof x==='string'&&x.length<=80)){
    const selected=value.slice(1).filter(Boolean)
    if(new Set(selected).size===selected.length)return {...state,showcase:value}
  }
  if(field==='period'&&Number.isSafeInteger(value))return {...state,period:value as number}
  if((field==='theme'||field==='title'||field==='pin')&&typeof value==='string')return {...state,[field]:value}
  return null
}
