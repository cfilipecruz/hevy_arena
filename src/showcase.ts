import {illustratedBy,type Award,type Journal} from './journal'

export const ranks=[['rookie',1],['regular',4],['veteran',8],['icon',13]] as const
function sustain(original:Award,weeks:number[],repeat=false){
  const later=weeks.filter(day=>original.date!==undefined&&day>original.date)
  return [0,4,12,52].map((goal,tier)=>{
    if(!tier)return {...original,tier}
    const date=later[goal-1]
    return {...original,tier,repeat,goal,value:Math.min(goal,later.length),date}
  })
}
export function album(book:Journal){
  const cards=new Map<string,Award[]>()
  for(const award of book.awards){
    const path=illustratedBy(award)
    const tier=path?.indexOf(award.id)??-1
    const a=tier<0?award:{...award,tier}
    const key=path?.[0]??a.family??a.id
    if(!cards.has(key))cards.set(key,[])
    cards.get(key)!.push(a)
  }
  const weeks=[...book.history.values()].map(w=>w.days[0]!)
  return [...cards.values()].map(entries=>{
    const visits=book.repeatsByMedal.get(entries[0]!.id)
    const stages=entries.length===1
      ?sustain(entries[0]!,visits?[...visits.values()]:weeks,!!visits)
      :entries
    stages.sort((a,b)=>a.tier-b.tier)
    const current=stages.filter(a=>a.date!==undefined).at(-1)
    const next=stages.find(a=>a.date===undefined)
    return {stages,current,next,base:current??stages[0]!}
  })
}
type Card=ReturnType<typeof album>[number]
type Stage=Card['stages'][number]
export const stageKey=(a:Stage)=>'repeat' in a?a.id+'@'+a.tier:a.id

export function eligibleDisplay(book:Journal,level:number){
  const cards=album(book)
  const titles=new Set<string>(ranks.filter(([,minimum])=>level>=minimum).map(([id])=>id))
  for(const entry of book.earned)titles.add(entry.id)
  const avatars=new Set<string>()
  const stages=new Map<string,string>()
  for(const card of cards){
    const root=card.stages[0]!.id
    if(card.current)avatars.add(root)
    for(const award of card.stages)if(award.date!==undefined)stages.set(stageKey(award),root)
  }
  return (input:string[])=>{
    const [title,avatar,...slots]=input
    const used=new Set<string>()
    return [title&&titles.has(title)?title:'',avatar&&avatars.has(avatar)?avatar:'',
      ...Array.from({length:3},(_,i)=>{
        const id=slots[i]
        const root=id&&stages.get(id)
        if(!root||used.has(root))return ''
        used.add(root)
        return id!
      })]
  }
}
