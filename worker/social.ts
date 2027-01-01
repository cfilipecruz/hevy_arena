import {Hono} from 'hono'
import {getCookie,setCookie,deleteCookie} from 'hono/cookie'
import {hash,now} from './identity'
import type {D1Database} from '@cloudflare/workers-types'

export const social=new Hono<{Bindings:{DB:D1Database}}>()
const cookie='arena-social-local'
const day=86400
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('')
const unavailable={error:'unavailable'}
const validName=(v:unknown):v is string=>typeof v==='string'&&/^[a-z][a-z0-9_]{2,19}$/.test(v)
const validID=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{48}$/.test(v)
type Person={id:string,name:string,badge:number,discover:number,expires:number}

// Network testing is restricted to local Wrangler and its local database.
social.post('/',async c=>{
  const origin=new URL(c.req.url).origin
  if(!['http://127.0.0.1:8787','http://localhost:8787'].includes(origin))return c.json(unavailable,404)
  if(c.req.header('Origin')!==origin||c.req.header('Content-Type')!=='application/json'||
    c.req.header('X-Arena-Social')!=='1'||Number(c.req.header('Content-Length')??0)>1024)return c.json(unavailable,403)
  const raw=await c.req.text()
  if(raw.length>1024)return c.json(unavailable,413)
  let data
  try{data=JSON.parse(raw)}catch{return c.json(unavailable,400)}
  if(!data||typeof data!=='object')return c.json(unavailable,400)
  const {action,name,id,team,days,objective,code,badge,discover}=data
  const db=c.env.DB,t=now()
  const sql=(q:string,...args:(string|number)[])=>db.prepare(q).bind(...args)
  // D1 also counts changes made by cleanup and invitation triggers.
  const changed=async(q:string,...args:(string|number)[])=>(await sql(q,...args).run()).meta.changes>0
  const token=getCookie(c,cookie)
  const me=validID(token)?await sql('SELECT id,name,badge,discover,expires FROM social_people WHERE session_digest=? AND expires>?',await hash(token),t).first<Person>():null
  if(!me&&action==='state')return c.json({me:null})
  if(!me&&action!=='create')return c.json(unavailable,401)
  const bucket=await hash('social:'+Math.floor(t/60)+':'+(me?.id??'register'))
  if(!await changed('INSERT INTO social_limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE attempts<?',bucket,t+120,me?80:15))return c.json(unavailable,429)
  if(action==='create'&&!me&&validName(name)){
    const secret=random()
    await db.batch([sql('DELETE FROM social_limits WHERE resets<=?',t),sql('DELETE FROM social_people WHERE expires<=?',t)])
    if(!await changed('INSERT OR IGNORE INTO social_people(id,name,session_digest,expires) VALUES (?,?,?,?)',random(),name,await hash(secret),t+30*day))return c.json(unavailable,409)
    setCookie(c,cookie,secret,{httpOnly:true,sameSite:'Strict',path:'/api/social',maxAge:30*day})
    return c.json({ok:true})
  }
  if(!me)return c.json(unavailable,400)
  const self=me.id
  if(action==='state'||action==='readUpdates'){
    const [peers,blocked,quests,members,mark]=await db.batch([
      sql('SELECT p.id,p.name,CASE WHEN e.accepted THEN p.badge END badge,e.accepted,e.outgoing FROM social_contacts e JOIN social_people p ON p.id=e.peer WHERE e.owner=? AND p.expires>? ORDER BY e.accepted,p.name',self,t),
      sql('SELECT p.id,p.name FROM social_blocks b JOIN social_people p ON p.id=b.subject WHERE owner=?',self),
      sql(`SELECT r.*,p.name,s.status,count(m.member) total,sum(m.status='done') progress,max(m.status='declined') declined
        FROM social_seats s JOIN social_rounds r ON s.round_id=r.id JOIN social_people p ON p.id=r.host
        JOIN social_seats m ON m.round_id=r.id WHERE s.member=? GROUP BY r.id ORDER BY started DESC,r.rowid DESC`,self),
      sql('SELECT s.member,s.round_id FROM social_rounds r JOIN social_seats s ON s.round_id=r.id WHERE r.host=? AND s.member<>?',self,self),
      sql('SELECT digest FROM social_marks WHERE owner=?',self)
    ])
    const key=await hash(JSON.stringify([self,peers!.results,quests!.results]))
    if(action==='readUpdates'){
      if(data.key!==key)return c.json(unavailable,409)
      await sql('INSERT INTO social_marks(owner,digest) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET digest=excluded.digest',self,key).run()
      return c.json({ok:true})
    }
    const last=mark!.results[0] as {digest:string}|undefined
    const notice={key,read:last?.digest===key}
    return c.json({me,notice,peers:peers!.results,blocked:blocked!.results,quests:quests!.results,members:members!.results})
  }
  if(action==='erase'){
    await changed('DELETE FROM social_people WHERE id=?',self)
    deleteCookie(c,cookie,{path:'/api/social'})
    return c.json({ok:true})
  }
  if(action==='profile'&&typeof discover==='boolean'&&Number.isInteger(badge)&&badge>=0&&badge<=3){
    await changed('UPDATE social_people SET discover=?,badge=? WHERE id=?',Number(discover),badge,self)
    return c.json({ok:true})
  }
  if(action==='invite'){
    const value=random()
    await changed('UPDATE social_people SET invite_digest=?,invite_until=? WHERE id=?',await hash(value),t+7*day,self)
    return c.json({code:value})
  }
  if(action==='revoke'){
    await changed('UPDATE social_people SET invite_digest=NULL WHERE id=?',self)
    return c.json({ok:true})
  }
  const visible=`p.id<>? AND p.expires>? AND NOT EXISTS(SELECT 1 FROM social_excluded WHERE owner=? AND subject=p.id)
      AND NOT EXISTS(SELECT 1 FROM social_contacts WHERE owner=? AND peer=p.id)`
  if(action==='find'&&validName(name)){
    const found=await sql('SELECT p.id,p.name FROM social_people p WHERE discover=1 AND p.name=? AND '+visible,name,self,t,self,self).first()
    return c.json({found})
  }
  if(action==='request'&&(validID(id)||validID(code))){
    const byCode=validID(code)
    const lookup=byCode?'invite_digest=? AND invite_until>?':'p.id=? AND discover=1'
    const args=byCode?[await hash(code),t]:[id]
    const sent=await changed('INSERT OR IGNORE INTO social_edges(sender,recipient,via_code) SELECT ?,p.id,? FROM social_people p WHERE '+lookup+' AND '+visible,self,Number(byCode),...args,self,t,self,self)
    return sent?c.json({ok:true}):c.json(unavailable,409)
  }
  if(action==='start'&&Array.isArray(team)&&team.length>=1&&team.length<=6&&team.every(validID)&&new Set(team).size===team.length&&
    [1,3,7,14].includes(days)&&['highFive','gratitude','resetBreak'].includes(objective)){
    const round=random(),ids=JSON.stringify(team)
    const [result]=await db.batch([
      sql(`INSERT INTO social_rounds SELECT ?,?,?,?,? WHERE
        (SELECT count(*) FROM social_contacts e JOIN social_people p ON p.id=e.peer
         WHERE e.owner=? AND e.accepted=1 AND p.expires>? AND e.peer IN (SELECT value FROM json_each(?)))=?
        AND NOT EXISTS(SELECT 1 FROM social_blocks WHERE owner IN (SELECT value FROM json_each(?)) AND subject IN (SELECT value FROM json_each(?)))
        AND (SELECT count(*) FROM social_rounds WHERE host=?)<100 AND ?>?`,round,self,objective,t,t+days*day,self,t+days*day,ids,team.length,ids,ids,self,me.expires,t+days*day),
      sql(`INSERT INTO social_seats SELECT ?,value,CASE WHEN value=? THEN 'joined' ELSE 'waiting' END FROM json_each(?)
           WHERE EXISTS(SELECT 1 FROM social_rounds WHERE id=?)`,round,self,JSON.stringify([self,...team]),round)
    ])
    return result!.meta.changes?c.json({ok:true}):c.json(unavailable,409)
  }
  if(!validID(id)||id===self)return c.json(unavailable,400)
  let ok=false
  if(action==='accept')ok=await changed('UPDATE social_edges SET accepted=1 WHERE sender=? AND recipient=? AND accepted=0',id,self)
  if(action==='remove')ok=await changed('DELETE FROM social_edges WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?)',self,id,id,self)
  if(action==='block')ok=await changed('INSERT OR IGNORE INTO social_blocks SELECT ?,peer FROM social_contacts WHERE owner=? AND peer=?',self,self,id)
  if(action==='unblock')ok=await changed('DELETE FROM social_blocks WHERE owner=? AND subject=?',self,id)
  if(action==='join'||action==='decline'||action==='done'){
    ok=await changed(`UPDATE social_seats SET status=? WHERE round_id=? AND member=? AND status=?
      AND EXISTS(SELECT 1 FROM social_rounds WHERE id=? AND deadline>?)
      AND NOT EXISTS(SELECT 1 FROM social_seats WHERE round_id=? AND status='declined')`,
      action==='join'?'joined':action==='decline'?'declined':'done',id,self,action==='done'?'joined':'waiting',id,t,id)
  }
  return ok?c.json({ok:true}):c.json(unavailable,409)
})
