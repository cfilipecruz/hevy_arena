// Independent, device-local social state. No API, account, journal or URL access.
type Action='friend'|'cheer'|'yes'|'no'
export type Message={from:string,to:string,id:string,action:Action,expires:number}
export type Round={id:string,team:string[],yes:string[],no:string[],expires:number}
export type Circle={
  readSummary?:string
  me:string,key:CryptoKey,rev:number,friends:string[],blocked:string[],spent:string[],
  invitations:Message[],rounds:Round[],replies:Message[],paused:boolean
}
const curve={name:'ECDSA',namedCurve:'P-256'}
const signParams={name:'ECDSA',hash:'SHA-256'}
const encode=(buf:ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(buf))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const decode=(s:string)=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
const bytes=(text:string)=>new TextEncoder().encode(text)
const lifetime=7*86400000
export const alias=(id:string)=>'@'+id.slice(2,12)
export async function createCircle():Promise<Circle>{
  const keys=await crypto.subtle.generateKey(curve,false,['sign','verify'])
  const me=encode(await crypto.subtle.exportKey('raw',keys.publicKey))
  return {me,key:keys.privateKey,rev:0,friends:[],blocked:[],spent:[],invitations:[],rounds:[],replies:[],paused:false}
}
export async function pack(state:Circle,msg:Message){
  if(msg.from!==state.me) throw Error()
  const body=['arena1',msg.from,msg.to,msg.id,msg.action,msg.expires].join('.')
  return body+'.'+encode(await crypto.subtle.sign(signParams,state.key,bytes(body)))
}
export async function unpack(state:Circle,code:string):Promise<Message>{
  if(code.length>650)throw Error()
  const [v,from,to,id,action,time,sig,...extra]=code.trim().split('#friend=').at(-1)!.split('.')
  const expires=Number(time)
  if(v!=='arena1'||!from||!to||!id||!sig||extra.length||!action||
    !/^[\w-]{87}$/.test(from)||!/^[a-f0-9-]{36}$/.test(id)||
    !['friend','cheer','yes','no'].includes(action)||!Number.isSafeInteger(expires)||
    expires<=Date.now()||expires>Date.now()+lifetime+60000||
    from===state.me||state.blocked.includes(from)||state.spent.includes(id)||
    (action==='friend'?to!=='any'||state.paused||state.friends.includes(from):to!==state.me))throw Error()
  const raw=decode(from)
  if(encode(raw.buffer)!==from)throw Error()
  const key=await crypto.subtle.importKey('raw',raw,curve,false,['verify'])
  const body=[v,from,to,id,action,time].join('.')
  if(!await crypto.subtle.verify(signParams,key,decode(sig),bytes(body)))throw Error()
  if(action==='cheer'&&!state.friends.includes(from))throw Error()
  if(action==='yes'||action==='no'){
    const round=state.rounds.find(r=>r.id===id)
    const invite=state.invitations.find(m=>m.id===id)
    if(round?(!round.team.includes(from)||round.yes.includes(from)||round.no.includes(from)||round.expires!==expires):
      (!invite||invite.expires!==expires||state.friends.includes(from)))throw Error()
  }
  return {from,to,id,action:action as Action,expires}
}
export function invite(s:Circle){
  const msg:Message={from:s.me,to:'any',id:crypto.randomUUID(),action:'friend',expires:Date.now()+lifetime}
  s.invitations=[msg,...s.invitations.filter(m=>m.expires>Date.now())]
  return msg
}
export function challenge(s:Circle,team:string[]){
  if(!team.length||team.length>6||new Set(team).size!==team.length||team.some(id=>!s.friends.includes(id)))throw Error()
  const round:Round={team,id:crypto.randomUUID(),expires:Date.now()+lifetime,yes:[],no:[]}
  s.rounds.unshift(round)
  return round
}
export const cheer=(s:Circle,r:Round,to:string):Message=>({from:s.me,id:r.id,expires:r.expires,action:'cheer',to})
export function decide(s:Circle,m:Message,accept:boolean):Message|undefined{
  if(m.expires<=Date.now()||s.blocked.includes(m.from)||s.spent.includes(m.id))throw Error()
  if(m.action==='yes'||m.action==='no'){
    const round=s.rounds.find(r=>r.id===m.id)
    if(round){
      if(!round.team.includes(m.from)||round.yes.includes(m.from)||round.no.includes(m.from))throw Error()
      ;(m.action==='yes'&&accept?round.yes:round.no).push(m.from)
      return
    }
    if(!s.invitations.some(i=>i.id===m.id))throw Error()
    s.invitations=s.invitations.filter(i=>i.id!==m.id)
  }
  s.spent.push(m.id)
  if(accept&&(m.action==='friend'||m.action==='yes')&&!s.friends.includes(m.from))s.friends.push(m.from)
  if(m.action==='friend'||m.action==='cheer'){
    const reply:Message={...m,from:s.me,to:m.from,action:accept?'yes':'no'}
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
    let stopped=false
    const timeout=setTimeout(fail,12000)
    function fail(){
      stopped=true
      clearTimeout(timeout)
      reject(new Error('local database unavailable'))
    }
    req.onblocked=fail
    req.onupgradeneeded=()=>{
      if(stopped)req.transaction?.abort()
      else req.result.createObjectStore('local')
    }
    req.onsuccess=()=>{
      clearTimeout(timeout)
      if(stopped)req.result.close()
      else resolve(req.result)
    }
    req.onerror=fail
  })
  try{
    return await new Promise<Circle|undefined>((resolve,reject)=>{
      const tx=db.transaction('local',next?'readwrite':'readonly')
      const table=tx.objectStore('local')
      const lookup=table.get('circle')
      const deadline=setTimeout(()=>{
        try{tx.abort()}catch{ /* Completion already queued. */ }
      },12000)
      tx.onabort=()=>{clearTimeout(deadline);reject()}
      tx.oncomplete=()=>{
        clearTimeout(deadline)
        if(next&&!erase)next.rev++
        resolve(erase?undefined:next??lookup.result)
      }
      lookup.onsuccess=()=>{
        if(!next)return
        const current:Circle|undefined=lookup.result
        if(current?(current.me!==next.me||current.rev!==next.rev):next.rev!==0){tx.abort();return}
        if(erase)table.delete('circle')
        else table.put({...next,rev:next.rev+1},'circle')
      }
    })
  }finally{db.close()}
}
