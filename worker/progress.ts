import {Hono} from 'hono'
import {getCookie} from 'hono/cookie'
import {hash,type Bindings} from './connection'
import {historyReady,readHistory} from './history'
import {accountPortrait,applyProgress,correct,initialProgress,project,type Projection,type Progress} from '../src/account'
import {journal} from '../src/journal'

export function profileEnabled(origin:string,env:Bindings){
  return origin==='http://localhost:3000'||env.ARENA_PRIVATE_PROGRESS==='1'
}

// A new consent must not reuse a stale tab's version. Leave room for increments.
function initialVersion(){
  const [high,low]=crypto.getRandomValues(new Uint32Array(2))
  return (high! & 0xffff)*2**32 + low! + 1
}

type Stored={zone:string|null,version:number|null,state:string|null}
type LockedState=Progress&{evidence:Projection,stamp?:{generation:string,revision:number,day:number}}
const owner=`c.session=? AND c.generation=? AND c.history_revision=? AND ${historyReady}`

export const progress=new Hono<{Bindings:Bindings}>()
progress.post('/',async c=>{
  const origin=new URL(c.req.url).origin
  if(!profileEnabled(origin,c.env))return c.body(null,404)
  const cookie=getCookie(c,origin==='http://localhost:3000'?'local-session':'__Host-session')??''
  if(!/^[a-f0-9]{64}$/.test(cookie))return c.body(null,401)
  const length=Number(c.req.header('Content-Length'))
  if(c.req.header('Content-Type')!=='application/json'||!Number.isInteger(length)||length<2||length>1024)return c.body(null,400)
  const input=await c.req.json<Record<string,unknown>>().catch(()=>null)
  if(!input||typeof input.generation!=='string'||!(/^[a-f0-9]{32}$/).test(input.generation)||
    !Number.isSafeInteger(input.revision)||typeof input.action!=='string'||!['view','enable','set','forget'].includes(input.action))return c.body(null,400)
  const db=c.env.DB
  const session=await hash(cookie)
  const args=[session,input.generation,Number(input.revision)] as const
  const stored=await db.prepare(`SELECT p.zone,p.version,p.state FROM connections c
    LEFT JOIN private_progress p ON p.account=c.account WHERE ${owner}`).bind(...args).first<Stored>()
  if(!stored)return c.body(null,409)
  if(!stored.version&&input.action==='view')return c.body(null,204)
  if(input.action!=='view'&&(input.version!==(stored.version??0)||
    (input.action==='enable')!==!stored.version))return c.body(null,409)
  if(input.action==='forget'){
    const deleted=await db.prepare(`DELETE FROM private_progress WHERE version=?
      AND account=(SELECT account FROM connections c WHERE ${owner}) RETURNING 1 AS removed`)
      .bind(stored.version,...args).first()
    return c.body(null,deleted?204:409)
  }
  let zone=stored.zone
  if(!zone){
    if(typeof input.zone!=='string'||!/^[a-zA-Z0-9_+./-]{1,64}$/.test(input.zone))return c.body(null,400)
    try{zone=new Intl.DateTimeFormat('en',{timeZone:input.zone}).resolvedOptions().timeZone}
    catch{return c.body(null,400)}
  }
  // Reuse only server-generated eligibility from the same settled import and
  // calendar day. Corrections, reauthorization and rollovers invalidate it.
  const storedState:LockedState|null=stored.state?JSON.parse(stored.state):null
  const {stamp:previous,evidence:prior,...values}=storedState??{...initialProgress(),stamp:undefined,evidence:undefined}
  const when=Date.now()
  const day=accountPortrait([],zone,when).today
  const calendarChange=input.action==='set'&&['challenge','reaction','aim'].includes(String(input.field))
  const fresh=previous?.generation===input.generation&&previous?.revision===input.revision&&previous?.day===day
  const before:Progress=values
  let evidence=prior
  let stamp=previous
  let book:ReturnType<typeof journal>|undefined
  let level=prior?.level
  if(!fresh||!prior||calendarChange){
    const snapshot=await readHistory(db,session)
    if(!snapshot||snapshot.revision!==input.revision)return c.body(null,409)
    const data=accountPortrait(snapshot.starts,zone,when)
    book=journal(data)
    level=data.level
    const history=book.history
    before.reactions=Object.fromEntries(Object.entries(before.reactions).filter(([start])=>history.has(+start)))
    // A scheduled future start can become eligible without another activity write.
    stamp=snapshot.starts.some(ms=>ms>when)?undefined:{generation:input.generation,revision:snapshot.revision,day}
  }
  const draft=input.action==='set'?applyProgress(before,book,input):before
  if(!draft)return c.body(null,400)
  if(book&&level!==undefined)evidence=project(book,level,draft)
  if(!evidence)return c.body(null,409)
  const state=correct(draft,evidence)
  const field=input.field
  if(input.action==='set'&&typeof field==='string'&&['theme','title','pin','period','showcase'].includes(field)&&
      JSON.stringify(state[field as keyof Progress])!==JSON.stringify(input.value))return c.body(null,403)

  if(field==='slot'&&state.showcase.some((id,i)=>id!==draft.showcase[i]))return c.body(null,403)

  // Rebuild derived evidence from corrected activity. Never accept a client score.
  const json=JSON.stringify({...state,evidence,stamp})
  if(json.length>100000)return c.body(null,413)
  let version=stored.version??0
  if(stored.state!==json){
    // Separate INSERT and UPDATE prevent a stale command recreating deleted progress.
    const statement=version===0
      ? db.prepare(`INSERT INTO private_progress(account,version,zone,state,updated,last_visit)
          SELECT account,?,?,?,unixepoch(),unixepoch() FROM connections c WHERE ${owner}
          ON CONFLICT(account) DO NOTHING RETURNING version`).bind(initialVersion(),zone,json,...args)
      : db.prepare(`UPDATE private_progress SET state=?,version=version+1,updated=unixepoch(),last_visit=max(last_visit,unixepoch())
          WHERE version=? AND account=(SELECT account FROM connections c WHERE ${owner})
          RETURNING version`).bind(json,version,...args)
    const result=await statement.first<{version:number}>()
    if(!result)return c.body(null,409)
    version=result.version
  }else{
    const valid=await db.prepare(`UPDATE private_progress SET last_visit=max(last_visit,unixepoch())
      WHERE version=? AND account=(SELECT account FROM connections c WHERE ${owner})
      RETURNING 1 AS visited`).bind(version,...args).first()
    if(!valid)return c.body(null,409)
  }
  const preferences={...state,attempts:state.attempts.map(({goal,objective,start,source})=>({goal,objective,start,source}))}
  return c.json({state:preferences,version,zone,evidence})
})
