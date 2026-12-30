import type { Bindings } from './connection'
import { settled, startsFor } from './evidence'
import { confirmed } from './medalEvidence'
import { localCalendar } from '../src/trainingCalendar'
import { journal } from '../src/journal'
import { eligibleDisplay } from '../src/showcase'

// Called only through the local preference gate. An existing opt-in owns the
// retention deadline. The browser never supplies an account, rank or unlock.
export async function showcase(env:Bindings,session:string,selection?:unknown){
  const {DB}=env
  if(selection!==undefined&&(!Array.isArray(selection)||selection.length!==5||
    selection.some(id=>typeof id!=='string'||id.length>64)))return 400
  const owner=await DB.prepare(`SELECT evidence_revision,handle,showcase,
    COALESCE((SELECT zone FROM vault_limits WHERE session=c.session),
      (SELECT zone FROM account_visits WHERE account=c.account)) AS zone
    FROM connections c JOIN private_profiles p ON c.account=p.account
    WHERE c.session=? AND c.expires>unixepoch() AND c.credentials<>'' AND p.retain_until>unixepoch()`)
    .bind(session).first<{evidence_revision:number,handle:string,showcase:string|null,zone:string|null}>()
  if(!owner)return 403
  if(!selection&&!owner.showcase)return 404
  if(!owner.zone)return 409
  const starts=await startsFor(DB,session,owner.evidence_revision)
  if(!starts)return 409
  const {data}=localCalendar(starts,owner.zone,Date.now())
  const book=journal(data,confirmed(data).earned)
  const requested:string[]=Array.isArray(selection)?selection:JSON.parse(owner.showcase!)
  const equipped=eligibleDisplay(book,data.level)(requested)
  const payload=JSON.stringify(equipped)
  if(selection&&JSON.stringify(selection)!==payload)return 400
  // Re-read and trim corrected choices without writing over a concurrent edit.
  const scope=`handle=? AND retain_until>unixepoch() AND account=(
    SELECT account FROM connections c WHERE c.session=? AND evidence_revision=? AND ${settled})`
  const changed=await DB.prepare(`UPDATE private_profiles SET showcase=? WHERE ${scope}
    AND showcase IS ? RETURNING retain_until`)
    .bind(payload,owner.handle,session,owner.evidence_revision,owner.showcase).first<{retain_until:number}>()
  if(!changed)return 409
  return {equipped,until:changed.retain_until,corrected:JSON.stringify(requested)!==payload}
}
