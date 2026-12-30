import {useEffect} from 'react'

// Messages only invalidate cached copies. Never transfer an identity, choice or session.
const name='arena.profile.refresh'
let local:BroadcastChannel|undefined
function shared(){
  if(typeof BroadcastChannel==='undefined')return
  return local??=new BroadcastChannel(name)
}

export function ownerChanged(){
  shared()?.postMessage(null)
}

export function useOwnerChanges(refresh:()=>void){
  useEffect(()=>{
    const channel=shared()
    channel?.addEventListener('message',refresh)
    const resume=(event:PageTransitionEvent)=>{if(event.persisted)refresh()}
    window.addEventListener('pageshow',resume)
    return ()=>{
      channel?.removeEventListener('message',refresh)
      window.removeEventListener('pageshow',resume)
    }
  },[refresh])
}
