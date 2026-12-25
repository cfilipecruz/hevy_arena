export const badges=['bag','moon','planet','toast'] as const
export const prompts={
  highFive:{name:'roundHighFive',action:'roundFiveDo',art:'link',prize:'fivePin',quip:'fiveJoke'},
  gratitude:{name:'roundGratitude',action:'roundThanksDo',art:'bear',prize:'thanksPin',quip:'thanksJoke'},
  resetBreak:{name:'roundBreak',action:'roundBreakDo',art:'hammock',prize:'breakPin',quip:'breakJoke'},
} as const
export type Objective=keyof typeof prompts
export type Person={id:string,name:string,badge:number}
export type Round={id:string,name:string,host:string,status:'waiting'|'joined'|'done'|'declined',started:number,deadline:number,total:number,progress:number,declined:number,objective:Objective}
export type Move='join'|'decline'|'done'|'rematch'
export type Setup={objective:Objective,days:number,team:string[]}

export const finished=(round:Round,now:number)=>round.progress===round.total||!!round.declined||round.deadline*1000<=now

// Practice is a separate, in-memory game. No contact identifiers, workout data or service calls.
export const cast:Person[]=[
  {id:'toast',name:'ToastMode',badge:3},
  {id:'orbit',name:'OrbitClub',badge:2},
  {id:'owl',name:'NightShift',badge:1},
]
export type Rehearsal=Round & {team:string[]}
export type Practice={rounds:Rehearsal[],sequence:number}
export function invite(now:number):Practice{
  const started=Math.floor(now/1000)
  return {sequence:1,rounds:[{
    id:'1',name:cast[0]!.name,host:cast[0]!.id,status:'waiting',started,deadline:started+86400,
    total:2,progress:1,declined:0,objective:'highFive',team:[cast[0]!.id]
  }]}
}
export function createPractice(state:Practice,setup:Setup,now:number):Practice{
  const {team,objective,days}=setup
  if(!team.length||team.length>cast.length||new Set(team).size!==team.length||
    !team.every(id=>cast.some(p=>p.id===id))||![1,3,7,14].includes(days))return state
  const sequence=state.sequence+1
  const started=Math.floor(now/1000)
  return {sequence,rounds:[{
    id:String(sequence),name:'ArenaDemo',host:'self',started,deadline:started+days*86400,
    total:team.length+1,progress:team.length,declined:0,objective,status:'joined',team
  },...state.rounds]}
}
export function play(state:Practice,id:string,move:Move,now:number):Practice{
  const q=state.rounds.find(r=>r.id===id)
  if(!q)return state
  if(move==='rematch'){
    if(!finished(q,now))return state
    return createPractice(state,{team:q.team,objective:q.objective,days:(q.deadline-q.started)/86400},now)
  }
  if(finished(q,now)||q.status!==(move==='done'?'joined':'waiting'))return state
  const changed:Rehearsal=move==='decline'?{...q,declined:1,status:'declined'}:
    move==='join'?{...q,status:'joined'}:{...q,status:'done',progress:q.progress+1}
  return {...state,rounds:state.rounds.map(r=>r.id===id?changed:r)}
}
