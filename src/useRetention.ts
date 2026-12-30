import {useEffect} from 'react'

// Thirty days exceeds the browser's signed 32-bit timer range.
export function useRetention(until:number|undefined,expire:()=>void){
  useEffect(()=>{
    if(until===undefined)return
    let timer:number
    function check(){
      clearTimeout(timer)
      const remaining=until!*1000-Date.now()
      if(remaining<=0)expire()
      else timer=window.setTimeout(check,Math.min(remaining,2147483647))
    }
    check()
    document.addEventListener('visibilitychange',check)
    window.addEventListener('pageshow',check)
    return ()=>{
      clearTimeout(timer)
      document.removeEventListener('visibilitychange',check)
      window.removeEventListener('pageshow',check)
    }
  },[until,expire])
}
