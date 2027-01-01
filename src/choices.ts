import {seasonalRecords} from './divisions'
import {applyPurchase,type Inventory,type ShopAction} from './rewardBook'
import type {Journal} from './journal'
import {calendar} from './questPlan'

export const objectives=['pace','ease','collect'] as const
export type Objective=typeof objectives[number]
export type StartPlan={kind:'start',objective:Objective,goal:number,answer?:'fits'|'miss'}

export type Choices={
  objective?:Objective
  restWeek?:number
  trophy?:number
  seasonTarget?:{key:number,weeks:number}
  inventory?:Inventory
  reminders?:boolean
  read?:string
  discovery?:string
  goals?:Record<number,number>
  following?:number
  aim?:{week:number,goal:number,from?:number,deadline?:number}
  reactions?:Record<number,string>
  feedback?:Record<string,string>
}
export type Choice=StartPlan|{kind:'objective',objective:Objective}|{kind:'seasonAim',weeks:number}|{kind:'trophy',key:number|null}|ShopAction|{kind:'reminders',enabled:boolean}|{kind:'read',key:string}|{kind:'deadline',day:number}|{kind:'discovery',code:string}|{kind:'forgetGoals'}|{kind:'event',track:boolean}|{kind:'goal',goal:number,from?:number}|{kind:'reaction',week:number,id:string}|{kind:'feedback',identity:string,id:string}

export function reminders(book:Journal,saved:Choices){
  const events:{key:string,text:string,day:number}[]=[]
  if(!saved.reminders)return events
  const days=book.history.get(book.current)?.days??[]
  const {aim}=saved
  if(aim){
    const due=aim.deadline??book.current+6
    const met=days[aim.goal-1]
    const message=met!==undefined?met<=due?'targetReached':'lateTarget':book.today>due?'deadlinePassed':'targetDue'
    events.push({key:[message,aim.week,aim.goal,due,met??''].join('.'),text:message,day:met??due})
  }
  const hit=calendar(book).event.hits
  if(hit!==undefined)events.push({key:'event.'+hit,text:'earnedEvent',day:hit})
  const award=book.earned[0]
  if(award?.date!==undefined&&award.date>=book.current){
    events.push({key:'badge.'+award.id+'.'+award.date,text:'newBadgeNotice',day:award.date})
  }
  return events
}

export function restoreChoices(saved:Choices,book:Journal):Choices{
  const {aim,feedback}=saved
  const reactions=Object.fromEntries(Object.entries(saved.reactions??{}).filter(([week])=>book.history.has(Number(week))))
  const following=saved.following===book.current&&calendar(book).canJoin?saved.following:undefined
  const records={...saved.goals}
  if(aim&&aim.week<book.current)records[aim.week]=aim.goal
  const goals=Object.fromEntries(Object.entries(records).filter(([week])=>{
    const distance=book.current-Number(week)
    return distance>0&&distance<=26*7&&distance%7===0
  }))
  const active=aim?.week===book.current&&aim.goal<=calendar(book).ceiling
  const source=aim?.from
  const validSource=source===undefined||Math.min(3,book.history.get(source)?.days.length??0)===aim?.goal
  const seasons=saved.trophy!==undefined||saved.seasonTarget?seasonalRecords(book):[]
  const trophy=seasons.find(record=>record.key===saved.trophy&&record.points>=60)?.key
  const seasonTarget=seasons.at(-1)?.key===saved.seasonTarget?.key?saved.seasonTarget:undefined
  return {objective:saved.objective,restWeek:saved.restWeek===book.current?saved.restWeek:undefined,trophy,seasonTarget,inventory:saved.inventory,reminders:saved.reminders,read:saved.read,discovery:saved.discovery,feedback,reactions,following,goals,aim:active&&validSource?aim:undefined}
}

export function changeChoice(saved:Choices,input:Choice,book:Journal,identity:string,code?:string,shop=false):Choices|undefined{
  const next=restoreChoices(saved,book)
  switch(input.kind){
    case 'objective':
      if(!objectives.includes(input.objective))return
      next.objective=input.objective
      break
    case 'start':{
      const {objective,goal,answer}=input
      if(!objectives.includes(objective)||answer!==undefined&&!['fits','miss'].includes(answer))return
      const plan=changeChoice(next,{kind:'goal',goal},book,identity)
      if(!plan)return
      plan.objective=objective
      if(!goal)plan.restWeek=book.current
      if(answer)plan.feedback={...plan.feedback,[identity]:answer}
      return plan
    }
    case 'trophy':{
      if(input.key!==null&&!seasonalRecords(book).some(row=>row.key===input.key&&row.points>=60))return
      next.trophy=input.key??undefined
      break
    }
    case 'seasonAim':{
      if(![0,3,6,8].includes(input.weeks))return
      const current=seasonalRecords(book).at(-1)!
      next.seasonTarget=input.weeks?{key:current.key,weeks:input.weeks}:undefined
      break
    }
    case 'redeem':
    case 'wearFrame':{
      if(!shop)return
      const inventory=applyPurchase(book,next.inventory,input)
      if(!inventory)return
      next.inventory=inventory
      break
    }
    case 'reminders':{
      if(typeof input.enabled!=='boolean')return
      next.reminders=input.enabled
      if(!input.enabled)delete next.read
      break
    }
    case 'read':{
      const key=reminders(book,next).map(item=>item.key).join('|')
      if(!key||input.key!==key)return
      next.read=key
      break
    }
    case 'deadline':{
      const {aim}=next
      if(!aim||!Number.isInteger(input.day)||input.day<book.today||input.day>book.current+6)return
      const {basis,slots}=calendar(book)
      if(aim.goal<=basis.count||aim.goal>basis.count+slots.filter(slot=>slot.open&&slot.day<=input.day).length)return
      next.aim={...aim,deadline:input.day}
      break
    }
    case 'discovery':{
      if(!code||input.code!==code)return
      next.discovery=next.discovery===code?undefined:code
      break
    }
    case 'forgetGoals':{
      next.goals={}
      break
    }
    case 'event':{
      if(typeof input.track!=='boolean'||input.track&&!calendar(book).canJoin)return
      next.following=input.track?book.current:undefined
      break
    }
    case 'goal':{
      const {goal,from}=input
      if(!Number.isInteger(goal)||goal<0||goal>calendar(book).ceiling||goal&&goal<=calendar(book).basis.count)return
      if(from!==undefined){
        const source=book.history.get(from)
        if(!source||from>=book.current||goal!==Math.min(3,source.days.length))return
      }
      delete next.restWeek
      next.aim=goal?{week:book.current,goal,from}:undefined
      break
    }
    case 'reaction':{
      if(!book.history.has(input.week)||!['','applause','grit','surprise'].includes(input.id))return
      const reactions={...next.reactions}
      if(input.id)reactions[input.week]=input.id
      else delete reactions[input.week]
      next.reactions=Object.fromEntries(Object.entries(reactions).sort(([a],[b])=>Number(a)-Number(b)).slice(-260))
      break
    }
    case 'feedback':{
      if(input.identity!==identity||!['','fits','miss'].includes(input.id))return
      const feedback={...next.feedback}
      if(input.id)feedback[identity]=input.id
      else delete feedback[identity]
      next.feedback=feedback
      break
    }
    default:return
  }
  return next
}
