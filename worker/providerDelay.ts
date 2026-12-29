import {lifetime, now} from './identity'

// Use the provider's clock for absolute deadlines when supplied. A broken or
// missing rate-limit hint falls back to the existing ten-minute pause.
export function providerDelay(response:Response):number|undefined {
  const hint=response.headers.get('Retry-After')?.trim()
  if(response.status!==429 && !(response.status===503&&hint))return
  if(!hint)return 600
  if(/^\d+$/.test(hint))return Math.min(lifetime,Math.max(1,Number(hint)))
  const date=Date.parse(hint)
  if(!Number.isFinite(date)||new Date(date).toUTCString()!==hint)return 600
  const providerTime=Date.parse(response.headers.get('Date')??'')
  const seconds=Math.ceil((date-(Number.isFinite(providerTime)?providerTime:now()*1000))/1000)
  return seconds>0?Math.min(lifetime,seconds):600
}

// checked_at gates all sync entry points. Keep the pending pass on the same
// deadline for a limited count request made at the end of reconciliation.
export const pauseReads=`UPDATE connections SET
  checked_at=max(checked_at,min(expires,unixepoch()+?1)),
  events_due=CASE WHEN page=0 AND events_started<>0 THEN min(expires,unixepoch()+?1) ELSE events_due END
  WHERE `
