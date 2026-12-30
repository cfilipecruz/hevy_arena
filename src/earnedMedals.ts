import {useEffect,useState} from 'react'
import type {confirmed} from '../worker/medalEvidence'

export type Evidence=ReturnType<typeof confirmed>

export function useExampleMedals(example?:string,step?:number){
  const [result,set]=useState<{url:string,proof:Evidence}>()
  const url=example&&'/api/medals/example/'+example+(step===undefined?'':'?step='+step)
  useEffect(()=>{
    if(!url)return
    const request=new AbortController()
    fetch(url,{signal:request.signal,credentials:'omit'}).then(async response=>{
      if(!response.ok)return
      const proof:Evidence=await response.json()
      if(!request.signal.aborted)set({url,proof})
    }).catch(()=>{ /* Offline examples retain public medals. */ })
    return ()=>request.abort()
  },[url])
  return result?.url===url?result?.proof:undefined
}
