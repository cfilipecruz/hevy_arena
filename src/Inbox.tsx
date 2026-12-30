import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
import {useTranslation} from 'react-i18next'
import {Medal} from './Medal'
import {finished,prompts,type Person,type Round} from './team'

export type InboxState={notice?:{key:string,read:boolean},me:Person&{discover:number,expires:number},peers:(Person&{outgoing:number,accepted:number})[],blocked:Person[],quests:Round[],members:{round_id:string,member:string}[]}
export const sharedAvailable=()=>['http://127.0.0.1:8787','http://localhost:8787'].includes(location.origin)
export async function call<T>(action:string,fields:object={},signal?:AbortSignal):Promise<T>{
  if(!sharedAvailable())throw Error()
  const deadline=AbortSignal.timeout(15000)
  const response=await fetch('/api/social',{method:'POST',headers:{'X-Arena-Social':'1','Content-Type':'application/json'},body:JSON.stringify({action,...fields}),redirect:'error',signal:signal?AbortSignal.any([signal,deadline]):deadline})
  if(!response.ok)throw Error()
  return response.json()
}
export function autoUpdates(){
  try{return sessionStorage.getItem('arena.inbox.poll')!=='off'}catch{return true}
}

function useSession(){
  const [owner,authorize]=useState<string>()
  const [visible,show]=useState(true)
  return {owner,authorize,visible,show}
}
const Context=createContext<ReturnType<typeof useSession>|null>(null)
export const useInbox=()=>useContext(Context)
export function InboxScope({children}:{children:ReactNode}){
  const session=useSession()
  return <Context.Provider value={session}>{children}</Context.Provider>
}

const order=(q:Round)=>q.status==='waiting'?0:q.status==='joined'?1:2
export const sortTurns=(a:Round,b:Round)=>order(a)-order(b)||a.deadline-b.deadline
export type Jump='requests'|'rounds'|'roundArchive'
function digest(state:InboxState){
  const now=Date.now()
  const active=state.quests.filter(q=>!finished(q,now)).sort(sortTurns)
  const pending=active.filter(q=>q.status==='waiting').length
  const requests=state.peers.filter(p=>!p.outgoing&&!p.accepted).length
  const won=state.quests.filter(q=>q.progress===q.total).length
  const first=active[0]
  return {requests,pending,won,closed:state.quests.length-active.length,open:active.length,
    turn:first&&{objective:first.objective,status:first.status,progress:first.progress,total:first.total}}
}

// The board keeps only counts and the next prompt. Unmounting discards them.
export function BoardInbox({jump,archive=false}:{jump:(place:Jump)=>void,archive?:boolean}){
  const {t}=useTranslation()
  const session=useInbox()
  const owner=session?.visible?session.owner:undefined
  const revoke=session?.authorize
  const [result,set]=useState<{owner:string,summary:ReturnType<typeof digest>}>()
  const summary=result&&result.owner===owner?result.summary:undefined
  const [loading,wait]=useState(false)
  const [error,warn]=useState(false)
  const [check,retry]=useState(0)
  useEffect(()=>{
    if(!owner||!sharedAvailable())return
    const controller=new AbortController()
    let busy=false
    async function refresh(){
      if(document.hidden||busy)return
      busy=true
      wait(true)
      try{
        const data=await call<InboxState>('state',{},controller.signal)
        if(controller.signal.aborted)return
        if(data.me?.id!==owner){set(undefined);revoke?.(undefined);return}
        set({owner,summary:digest(data)});warn(false)
      }catch{
        if(!controller.signal.aborted){set(undefined);warn(true)}
      }finally{busy=false;if(!controller.signal.aborted)wait(false)}
    }
    void refresh()
    const live=autoUpdates()
    const timer=live?setInterval(refresh,20000):undefined
    if(live)document.addEventListener('visibilitychange',refresh)
    return ()=>{controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
  },[owner,revoke,check])
  if(!owner||!sharedAvailable())return null
  if(error)return <button disabled={loading} className="link" onClick={()=>retry(check+1)}>{t('boardProblem')} · {t('boardRefresh')} ↻</button>
  if(!summary)return <p role="status">{t('readLocal')}</p>
  const {requests,pending,won,closed,open,turn}=summary
  if(archive)return closed?<button className="inboxJump" onClick={()=>jump('roundArchive')}>
    <Medal motif="crown"/><span><small>{t('boardArchive')}</small>
      {t('teamClosed',{count:closed})} · {t('teamWins',{count:won})}</span><b>→</b>
  </button>:null
  if(!requests&&!turn)return null
  return <div className="teamUpdates" aria-live="polite">
    {!!requests&&<button className="inboxJump" onClick={()=>jump('requests')}>
      <Medal motif="postcard"/><span><small>{t('friends')}</small>{t('boardRequests',{count:requests})}</span><b>→</b>
    </button>}
    {turn&&<button className="inboxJump" onClick={()=>jump('rounds')}>
      <Medal motif={prompts[turn.objective].art}/>
      <span><small>{pending?t('boardInvite',{count:pending}):t(turn.status==='joined'?'roundTurn':'boardWaiting')} · {t('openRounds',{count:open})}</small>
        {t(prompts[turn.objective].name)} · {turn.progress}/{turn.total}</span>
      <b>→</b>
    </button>}
  </div>
}
