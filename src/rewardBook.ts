import {eventFor,type Journal} from './journal'

export const frames=[
  {id:'emberFrame',cost:2,color:'#ff8a55',edge:'solid'},
  {id:'oceanFrame',cost:4,color:'#62d9ec',edge:'dashed'},
  {id:'auroraFrame',cost:6,color:'#b6ef86',edge:'double'}
] as const
export type Frame=typeof frames[number]['id']
export type Receipt={item:Frame,week:number}
export type Inventory={purchases:Receipt[],worn?:Frame}
export type ShopAction={kind:'redeem'|'wearFrame',item:string}

export function rewards(book:Journal,saved?:Inventory){
  const credits=[...book.history.keys()].filter(start=>eventFor(book,start).hits!==undefined).sort((a,b)=>a-b)
  let balance=credits.length
  const purchases:Receipt[]=[]
  for(const entry of saved?.purchases??[]){
    const frame=frames.find(f=>f.id===entry.item)
    if(!frame||entry.week>book.current||purchases.some(p=>p.item===entry.item))continue
    purchases.push(entry)
    balance-=frame.cost
  }
  // Corrections suspend the last purchases first. Reinstatement never charges twice.
  const enabled=new Set<Frame>()
  let remaining=credits.length
  for(const receipt of purchases){
    const price=frames.find(f=>f.id===receipt.item)!.cost
    if(price>remaining)break
    remaining-=price
    enabled.add(receipt.item)
  }
  const worn=frames.find(f=>f.id===saved?.worn&&enabled.has(f.id))
  return {credits,balance,purchases,enabled,worn}
}

export function applyPurchase(book:Journal,saved:Inventory|undefined,action:ShopAction):Inventory|undefined{
  const {purchases,balance,enabled}=rewards(book,saved)
  if(action.kind==='wearFrame'&&action.item==='')return {purchases}
  const frame=frames.find(f=>f.id===action.item)
  if(!frame)return
  if(action.kind==='wearFrame'){
    if(!enabled.has(frame.id))return
    return {purchases,worn:frame.id}
  }
  if(balance<frame.cost||purchases.some(p=>p.item===frame.id))return
  return {purchases:[...purchases,{item:frame.id,week:book.current}],worn:saved?.worn}
}
