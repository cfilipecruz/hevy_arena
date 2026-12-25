import {eventFor,type Journal} from './journal'
import {scores} from './lab/progression'

export function plan(book:Journal,start:number) {
  const prior=[1,2,3,4].map(i=>book.history.get(start-7*i)?.days.length??0)
  const days=prior.reduce((a,b)=>a+b,0)
  const weeks=prior.filter(Boolean).length
  const pace=weeks?Math.min(scores.length,Math.round(days/weeks)):1
  const count=book.history.get(start)?.days.length??0
  return {pace,days,weeks,count}
}

// Work in the journal's local calendar indices so clock changes never add a slot.
export function calendar(book:Journal){
  const {current,today,history}=book
  const days=history.get(current)?.days??[]
  const event=eventFor(book,current)
  const slots=Array.from({length:7},(_,offset)=>{
    const day=current+offset
    const logged=days.indexOf(day)
    const open=day>=today&&logged<0
    const visits=[1,2,3,4].filter(i=>history.get(current-7*i)?.days.includes(day-i*7)).length
    const eligible=event.key==='ticket'||(event.key==='mirrorWeek'?visits>0:event.key==='wild'?visits===0:
      days.length?day>=days[0]!+2:offset<=4)
    return {day,visits,open,logged:logged>=0,xp:scores[logged]??0,sticker:event.hits===day,
      eventSlot:open&&event.hits===undefined&&eligible}
  })
  const free=slots.filter(s=>s.open)
  const ceiling=Math.min(scores.length,days.length+free.length)
  const basis=plan(book,current)
  const target=Math.min(ceiling,Math.max(basis.count+1,basis.pace))
  return {slots,ceiling,target,basis,canJoin:slots.some(s=>s.eventSlot),event}
}
