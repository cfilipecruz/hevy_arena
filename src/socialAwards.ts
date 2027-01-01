import type {Circle} from './circle'
import type {Round} from './team'

type Outcome={id:string,size:number,done:number,declined:boolean}
export function socialAwards(contacts:number,history:Outcome[]){
  const won=history.filter(row=>row.size>=2&&row.done===row.size&&!row.declined)
  const cups=won.filter(row=>row.size>=3)
  const pins=[
    {label:'socialPin',motif:'link',value:contacts,target:1},
    {label:'pairPin',motif:'toast',value:won.length,target:1},
    {label:'relayPin',motif:'postcard',value:won.length,target:3},
    {label:'chainPin',motif:'crown',value:cups.length,target:1}
  ] as const
  return {pins,cups}
}

export function codeResults(circle:Circle){
  return circle.rounds.map(round=>({id:round.id,size:round.team.length+1,done:round.yes.length+1,declined:round.no.length>0}))
}

export function inboxResults(rounds:Round[]){
  return rounds.filter(round=>round.status==='done').map(round=>({
    id:round.id,size:round.total,done:round.progress,declined:!!round.declined
  }))
}
