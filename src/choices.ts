import type {Journal} from './journal'
import {calendar} from './questPlan'

export type Choices={
  discovery?:string
  goals?:Record<number,number>
  following?:number
  aim?:{week:number,goal:number,from?:number}
  reactions?:Record<number,string>
  feedback?:Record<string,string>
}
export type Choice={kind:'discovery',code:string}|{kind:'forgetGoals'}|{kind:'event',track:boolean}|{kind:'goal',goal:number,from?:number}|{kind:'reaction',week:number,id:string}|{kind:'feedback',identity:string,id:string}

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
  return {discovery:saved.discovery,feedback,reactions,following,goals,aim:active&&validSource?aim:undefined}
}

export function changeChoice(saved:Choices,input:Choice,book:Journal,identity:string,code?:string){
  const next=restoreChoices(saved,book)
  switch(input.kind){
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
