// Independent, device-local social state. No API, account, journal or URL access.
import type {Objective} from './team'

type Action='friend'|'cheer'|'yes'|'no'
export const durations=[1,3,7,14]
type Terms={objective?:Objective,days?:number}
export type Message=Terms&{from:string,to:string,id:string,action:Action,expires:number,guest?:boolean}
export type Round=Terms&{rematchOf?:string,id:string,team:string[],yes:string[],no:string[],expires:number}
export type Circle={
  me:string,key:CryptoKey,rev:number,friends:string[],blocked:string[],spent:string[],
  invitations:Message[],rounds:Round[],replies:Message[],paused:boolean
}
const curve={name:'ECDSA',namedCurve:'P-256'}
const signParams={name:'ECDSA',hash:'SHA-256'}
const encode=(buf:ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(buf))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const decode=(s:string)=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
const bytes=(text:string)=>new TextEncoder().encode(text)
const day=86400000
const lifetime=7*day
const validObjective=(v:string):v is Objective=>v==='highFive'||v==='gratitude'||v==='resetBreak'
function bodyFor(msg:Message){
  const fields=[msg.from,msg.to,msg.id,msg.action,msg.expires]
  // Existing signed friend requests, legacy high fives and their replies keep v1.
  if(msg.objective===undefined&&msg.days===undefined)return ['arena1',...fields].join('.')
  if(!msg.objective||!validObjective(msg.objective)||!msg.days||!durations.includes(msg.days)||msg.action==='friend')throw Error()
  return ['arena2',...fields,msg.objective,msg.days].join('.')
}
function accepts(round:Round,m:Message){
  return !round.no.length&&round.team.includes(m.from)&&!round.yes.includes(m.from)&&round.expires===m.expires&&
    round.objective===m.objective&&round.days===m.days
}
export const alias=(id:string)=>'@'+id.slice(2,12)
export async function createCircle():Promise<Circle>{
  const keys=await crypto.subtle.generateKey(curve,false,['sign','verify'])
  const me=encode(await crypto.subtle.exportKey('raw',keys.publicKey))
  return {me,key:keys.privateKey,rev:0,friends:[],blocked:[],spent:[],invitations:[],rounds:[],replies:[],paused:false}
}
export async function pack(state:Circle,msg:Message){
  if(msg.from!==state.me) throw Error()
  const body=bodyFor(msg)
  return body+'.'+encode(await crypto.subtle.sign(signParams,state.key,bytes(body)))
}
export async function unpack(state:Circle,code:string):Promise<Message>{
  if(code.length>650)throw Error()
  const parts=code.trim().split('#friend=').at(-1)!.split('.')
  const sig=parts.pop()
  const [v,from,to,id,action,time,objective,length]=parts
  const days=Number(length)
  let terms:Terms={}
  if(v==='arena2'){
    if(parts.length!==8||!objective||!validObjective(objective)||!durations.includes(days)||String(days)!==length||action==='friend')throw Error()
    terms={objective,days}
  }else if(v!=='arena1'||parts.length!==6)throw Error()
  const expires=Number(time)
  if(!from||!to||!id||!sig||!action||
    !/^[\w-]{87}$/.test(from)||!/^[a-f0-9-]{36}$/.test(id)||
    !['friend','cheer','yes','no'].includes(action)||!Number.isSafeInteger(expires)||String(expires)!==time||
    expires<=Date.now()||expires>Date.now()+(terms.days??7)*day+60000||
    from===state.me||state.blocked.includes(from)||state.spent.includes(id)||
    (action==='friend'?to!=='any'||state.paused||state.friends.includes(from):to!==state.me))throw Error()
  const raw=decode(from)
  if(encode(raw.buffer)!==from)throw Error()
  const key=await crypto.subtle.importKey('raw',raw,curve,false,['verify'])
  const message:Message={from,to,id,action:action as Action,expires,...terms}
  const body=bodyFor(message)
  if(!await crypto.subtle.verify(signParams,key,decode(sig),bytes(body)))throw Error()
  if(action==='cheer'&&!state.friends.includes(from))throw Error()
  if(action==='yes'||action==='no'){
    const round=state.rounds.find(r=>r.id===id)
    const invite=state.invitations.find(m=>m.id===id)
    if(round?!accepts(round,message):
      (!invite||terms.objective||invite.expires!==expires||state.friends.includes(from)))throw Error()
  }
  return message
}
export function invite(s:Circle){
  const msg:Message={from:s.me,to:'any',id:crypto.randomUUID(),action:'friend',expires:Date.now()+lifetime}
  s.invitations=[msg,...s.invitations.filter(m=>m.expires>Date.now())]
  return msg
}
export function challenge(s:Circle,team:string[],objective:Objective='highFive',days=7){
  if(!durations.includes(days)||!validObjective(objective))throw Error()
  if(!team.length||team.length>6||new Set(team).size!==team.length||team.some(id=>!s.friends.includes(id)))throw Error()
  const terms=objective==='highFive'&&days===7?{}:{objective,days}
  const round:Round={team:[...team],id:crypto.randomUUID(),expires:Date.now()+days*day,yes:[],no:[],...terms}
  s.rounds.unshift(round)
  return round
}
export function rematch(s:Circle,id:string){
  const prior=s.rounds.find(r=>r.id===id)
  if(!prior||!(prior.no.length||prior.expires<=Date.now()||prior.yes.length===prior.team.length))throw Error()
  const next=challenge(s,prior.team,prior.objective,prior.days)
  next.rematchOf=prior.id
  return next
}
export function cheer(s:Circle,r:Round,to:string):Message{
  if(r.no.length||r.expires<=Date.now()||!r.team.includes(to)||r.yes.includes(to)||!s.friends.includes(to))throw Error()
  return {from:s.me,id:r.id,expires:r.expires,action:'cheer',to,objective:r.objective,days:r.days}
}
export function socialPins(s:Circle){
  const wins=s.rounds.filter(r=>!r.no.length&&r.yes.length===r.team.length)
  const ids=new Set(wins.map(r=>r.id))
  return [
    {key:'socialPin',motif:'link',earned:!!s.friends.length},
    {key:'guestPin',motif:'postcard',earned:s.replies.some(m=>m.guest&&m.action==='yes')},
    {key:'duetPin',motif:'bolt',earned:wins.some(r=>r.team.length===1)},
    {key:'chainPin',motif:'crown',earned:wins.some(r=>r.team.length>1)},
    {key:'againPin',motif:'loop',earned:wins.some(r=>r.rematchOf&&ids.has(r.rematchOf))},
    {key:'mixPin',motif:'mixTape',earned:new Set(wins.map(r=>r.objective??'highFive')).size===3},
  ] as const
}
export function decide(s:Circle,m:Message,accept:boolean):Message|undefined{
  if(m.expires<=Date.now()||s.blocked.includes(m.from)||s.spent.includes(m.id))throw Error()
  if(m.action==='yes'||m.action==='no'){
    const round=s.rounds.find(r=>r.id===m.id)
    if(round){
      if(!accepts(round,m))throw Error()
      ;(m.action==='yes'&&accept?round.yes:round.no).push(m.from)
      return
    }
    if(m.objective||!s.invitations.some(i=>i.id===m.id&&i.expires===m.expires))throw Error()
    s.invitations=s.invitations.filter(i=>i.id!==m.id)
  }
  s.spent.push(m.id)
  if(accept&&(m.action==='friend'||m.action==='yes')&&!s.friends.includes(m.from))s.friends.push(m.from)
  if(m.action==='friend'||m.action==='cheer'){
    const reply:Message={...m,from:s.me,to:m.from,action:accept?'yes':'no',guest:m.action==='cheer'}
    s.replies.unshift(reply)
    return reply
  }
}
export function forget(s:Circle,id:string,block:boolean){
  if(block&&!s.blocked.includes(id))s.blocked.push(id)
  s.friends=s.friends.filter(k=>k!==id)
  s.replies=s.replies.filter(m=>m.to!==id)
  s.rounds=s.rounds.filter(r=>!r.team.includes(id))
}

// Structured cloning preserves the non-exportable signing key. Reject stale tab writes.
export async function circleStore(next?:Circle,erase=false):Promise<Circle|undefined>{
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('arena-friends-v1',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('local')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject()
  })
  try{
    return await new Promise<Circle|undefined>((resolve,reject)=>{
      const tx=db.transaction('local',next?'readwrite':'readonly')
      const table=tx.objectStore('local')
      const lookup=table.get('circle')
      tx.onabort=()=>reject()
      tx.oncomplete=()=>resolve(erase?undefined:next??lookup.result)
      lookup.onsuccess=()=>{
        if(!next)return
        const current:Circle|undefined=lookup.result
        if(current?(current.me!==next.me||current.rev!==next.rev):next.rev!==0){tx.abort();return}
        if(erase)table.delete('circle')
        else{next.rev++;table.put(next,'circle')}
      }
    })
  }finally{db.close()}
}
