import {lifetime, now} from './identity'
import type { Bindings } from './connection'

// A 2xx may still have an interrupted body. Leave validation to the owning
// route and discard parse errors, which may contain excerpts of private data.
export async function workoutBody<T>(response:Response):Promise<T|undefined>{
  try{return await response.json() as T}catch{return undefined}
}

export async function pauseInvalid(db:Bindings['DB'],guard:string,...claim:(string|number)[]):Promise<'retry'>{
  await db.prepare(pauseReads+guard).bind(60,...claim).run()
  return 'retry'
}

// Only idempotent workout reads use this retry policy. A spent refresh grant
// must never be resubmitted after an interrupted exchange.
export async function readWorkout(path:string,token:string) {
  try{
    return await fetch('https://api.hevyapp.com/v1/workouts'+path,{
      headers:{Authorization:'Bearer '+token,Accept:'application/json'},
      redirect:'manual',signal:AbortSignal.timeout(12000),
    })
  }catch{
    return undefined
  }
}

// Use the provider's clock for absolute deadlines when supplied. A broken or
// missing rate-limit hint falls back to the existing ten-minute pause.
export function providerDelay(response:Response|undefined):number|undefined {
  if(!response)return 60
  const hint=response.headers.get('Retry-After')?.trim()
  const limited=response.status===429
  if(!limited&&response.status!==408&&response.status<500)return
  const fallback=limited?600:60
  if(!hint)return fallback
  if(/^\d+$/.test(hint))return Math.min(lifetime,Math.max(1,Number(hint)))
  const date=Date.parse(hint)
  if(!Number.isFinite(date)||new Date(date).toUTCString()!==hint)return fallback
  const providerTime=Date.parse(response.headers.get('Date')??'')
  const seconds=Math.ceil((date-(Number.isFinite(providerTime)?providerTime:now()*1000))/1000)
  return seconds>0?Math.min(lifetime,seconds):fallback
}

// checked_at gates all sync entry points. Keep the pending pass on the same
// deadline for a limited count request made at the end of reconciliation.
export const pauseReads=`UPDATE connections SET
  checked_at=max(checked_at,min(expires,unixepoch()+?1)),
  events_due=CASE WHEN page=0 AND events_started<>0 THEN min(expires,unixepoch()+?1) ELSE events_due END
  WHERE `
