import {discovery} from '../src/discovery'
import {totals,changes} from '../src/visitTotals'
import {changeChoice,restoreChoices,type Choices,type Choice} from '../src/choices'
import {hash} from './identity'
import {localCalendar} from '../src/trainingCalendar'
import {journal} from '../src/journal'
import {confirmed} from './medalEvidence'
import {settled,startsFor} from './evidence'
import type { Bindings } from './connection'

type Settings={welcome:boolean;summary:boolean;celebrate:boolean}
type Stored={choices:string;version:number;acknowledged:number;welcome:number;summary:number;celebrate:number;snapshot:string|null}
type Totals={sessions:number;xp:number;level:number;rank:string;identity:string;medals:number;
  discoveries:number;quests:number;rewards:number;seasons:number;signature:string}
type Visit={shop?:boolean;choices?:Choices;guard:string;version:number;revision:number;day:number;mode:'first'|'return'|'home';settings:Settings;
  restored?:number
  changes?:{recent:number;adjusted:boolean;xp:number;level:number;rank:boolean;identity:boolean;
    discoveries:number;medals:number;quests:number;rewards:number;seasons:number}}

// A certificate already issued in this session keeps its original calendar.
// A new session inherits the last acknowledged account zone, even on another device.
export async function visitState(env:Bindings,session:string){
  if(env.ARENA_WELCOME!=='1')return null
  return env.DB.prepare(`SELECT v.choices,v.version,v.acknowledged,v.welcome,v.summary,v.celebrate,v.snapshot,v.zone
    FROM account_visits v JOIN connections c ON c.account=v.account
    WHERE c.session=? AND c.expires>unixepoch() AND c.credentials<>''`)
    .bind(session).first<Stored&{zone:string|null}>()
}

export async function visitZone(env:Bindings,session:string){
  return (await visitState(env,session))?.zone??undefined
}

export async function visitFor(db:Bindings['DB'],session:string,revision:number,zone:string,
  calendar:ReturnType<typeof localCalendar>,proof:ReturnType<typeof confirmed>,current?:Stored|null){
  const saved=current===undefined?await db.prepare(`SELECT choices,version,acknowledged,welcome,summary,celebrate,snapshot FROM account_visits
    WHERE account=(SELECT account FROM connections WHERE session=? AND expires>unixepoch())`)
    .bind(session).first<Stored>():current
  const settings:Settings=saved?{welcome:!!saved.welcome,summary:!!saved.summary,celebrate:!!saved.celebrate}:
    {welcome:true,summary:true,celebrate:true}
  const {data,eligible}=calendar
  const book=journal(data,proof.earned)
  const fingerprint=(values:number[])=>hash(JSON.stringify([zone,values]))
  const stats:Totals={...totals(data,book),sessions:eligible.length,signature:await fingerprint(eligible)}
  const fresh=saved?.snapshot&&saved.acknowledged>Date.now()-30*86400000
  const previous:Totals|undefined=fresh?JSON.parse(saved!.snapshot!):undefined
  const view:Visit={choices:restoreChoices(JSON.parse(saved?.choices??'{}'),book),guard:await hash(`visit:${session}:${revision}:${zone}:${stats.signature}:${previous?.signature??"expired"}`),version:saved?.version??0,revision,day:data.today,mode:saved?'home':'first',settings}
  // A deleted baseline cannot support correction or reward deltas. Only count
  // currently eligible starts strictly after the last acknowledgment.
  if(saved&&!previous&&(settings.welcome||settings.summary)){
    const recent=eligible.filter(ms=>ms>saved.acknowledged).length
    if(recent){
      view.mode='return'
      view.restored=recent
    }
  }
  if(saved&&previous&&previous.signature!==stats.signature){
    const old=eligible.filter(ms=>ms<=saved.acknowledged)
    const recent=eligible.length-old.length
    const adjusted=await fingerprint(old)!==previous.signature
    const delta=changes(stats,previous,recent,adjusted)
    if((settings.welcome||settings.summary)&&Object.entries(delta).some(([k,v])=>k!=='adjusted'&&!!v)){
      view.mode='return'
      view.changes=delta
    }
  }
  return {view,stats}
}

export type WelcomeView=Visit

export async function saveVisit(env:Bindings,session:string,body:Record<string,unknown>,zone:string,shop=false){
  const {DB}=env
  if(!['ack','settings','mute','choice','start'].includes(String(body.action))||typeof body.action!=='string'||
    !Number.isSafeInteger(body.version)||!Number.isSafeInteger(body.revision)||!Number.isSafeInteger(body.day))return 400
  const choice=body.action==='choice'
  const start=body.action==='start'
  const settings=body.action==='settings'
  if(Object.keys(body).length!==(settings?8:choice||start?6:5)||settings&&
    [body.welcome,body.summary,body.celebrate].some(value=>typeof value!=='boolean'))return 400
  const revision=Number(body.revision)
  const starts=await startsFor(DB,session,revision)
  if(!starts)return 409
  const now=Date.now()
  const calendar=localCalendar(starts,zone,now)
  const proof=confirmed(calendar.data)
  const {view,stats}=await visitFor(DB,session,revision,zone,calendar,proof)
  if(body.guard!==view.guard||body.day!==view.day||body.version!==view.version||settings&&!view.version)return 409
  let initial:Choices={}
  if(choice||start){
    if(start!==(view.version===0)||!body.choice||typeof body.choice!=='object'||Array.isArray(body.choice))return 400
    const input=body.choice as Choice
    if(start!==(input.kind==='start')||input.kind==='start'&&input.answer&&calendar.data.sample<4)return 400
    const book=journal(calendar.data,proof.earned)
    const choices=changeChoice(view.choices??{},input,book,calendar.data.personality,discovery(calendar.data)?.code,shop)
    if(!choices)return 400
    initial=choices
  }
  if(choice){
    const changed=await DB.prepare(`UPDATE account_visits SET version=version+1,choices=?
      WHERE version=? AND account=(SELECT account FROM connections c WHERE session=? AND evidence_revision=? AND ${settled})
      RETURNING version`).bind(JSON.stringify(initial),body.version,session,revision).first()
    return changed?204:409
  }
  if(settings){
    const changed=await DB.prepare(`UPDATE account_visits SET version=version+1,welcome=?,summary=?,celebrate=?
      WHERE version=? AND account=(SELECT account FROM connections c WHERE session=? AND evidence_revision=? AND ${settled})
      RETURNING version`).bind(Number(body.welcome),Number(body.summary),Number(body.celebrate),body.version,session,revision).first()
    return changed?204:409
  }
  const next=view.settings
  const mute=body.action==='mute'
  // The baseline is server-derived. A replay or a second tab cannot overwrite
  // a newer acknowledgment, nor can a save cross a sync revision.
  const result=await DB.prepare(`INSERT INTO account_visits(account,version,acknowledged,welcome,summary,celebrate,snapshot,zone,choices)
    SELECT account,1,?,?,?,?,?,?,? FROM connections c WHERE session=? AND evidence_revision=? AND ${settled}
      AND (?=0 OR EXISTS(SELECT 1 FROM account_visits WHERE account=c.account AND version=?))
    ON CONFLICT(account) DO UPDATE SET version=account_visits.version+1,acknowledged=excluded.acknowledged,
      welcome=excluded.welcome,summary=excluded.summary,celebrate=excluded.celebrate,snapshot=excluded.snapshot,zone=excluded.zone
      WHERE account_visits.version=? RETURNING version`)
    .bind(now,Number(!mute&&next.welcome),Number(!mute&&next.summary),Number(next.celebrate),
      JSON.stringify(stats),zone,JSON.stringify(initial),session,revision,body.version,body.version,body.version).first()
  return result?204:409
}
