import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import app from '../worker'
import {hash} from '../worker/identity'

export const origin='http://localhost:3000'
export const cookie='1'.repeat(64),other='2'.repeat(64)
export async function setup(afterPage?:(db:DatabaseSync)=>void, afterList?:(db:DatabaseSync)=>void){
  const db=new DatabaseSync(':memory:')
  for(const name of readdirSync('migrations').filter(k=>k.endsWith('.sql')).sort()){
    db.exec(readFileSync('migrations/'+name,'utf8'))
  }
  for(const identity of [cookie,other]){
    const session=await hash(identity)
    db.prepare(`INSERT INTO connections(account,session,credentials,expires,page,events_since,events_due,refresh_at)
      VALUES (?,?, 'sealed',unixepoch()+80000,0,unixepoch(),unixepoch()+300,unixepoch()+500)`).run(identity,session)
    db.prepare('INSERT INTO activity VALUES (?,?,?,1)').run(session,'local-record',Date.UTC(2020,0,1))
  }
  const env={HEVY_CLIENT_ID:'test',HEVY_CLIENT_SECRET:'fixture',ARENA_TOKEN_KEY:'test',DB:{
    batch(items:{run:()=>unknown}[]){return items.map(item=>item.run())},
    prepare(sql:string){
      const stmt=db.prepare(sql)
      return {bind:(...args:string[])=>({
        run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args),all:()=>{
          const results=stmt.all(...args)
          if(sql.includes('SELECT workout,started')) afterPage?.(db)
          if(sql.includes('FROM credentials')) afterList?.(db)
          return {results}
        }
      })}
    }
  }}
  function post(values:object={},identity=cookie,from=origin,host=origin){
    const body=JSON.stringify({action:'audit',zone:'UTC',...values})
    return app.request(host+'/api/auth/hevy/vault',{method:'POST',headers:{
      'Content-Length':String(body.length),'Content-Type':'application/json',Origin:from,Cookie:'local-session='+identity
    },body},env)
  }
  async function portrait(){
    const response=await app.request(origin+'/api/auth/hevy/session',{headers:{
      Cookie:'local-session='+cookie,'X-Arena-Portrait':'1'
    }},env)
    return response.json()
  }
  async function profile(values:object={},identity=cookie,from=origin,host=origin){
    const row=db.prepare('SELECT generation,history_revision AS revision FROM connections WHERE session=?').get(await hash(identity))
    const body=JSON.stringify({...row,action:'view',zone:'UTC',...values})
    return app.request(host+'/api/auth/hevy/progress',{method:'POST',headers:{
      'Content-Length':String(body.length),'Content-Type':'application/json',Origin:from,Cookie:'local-session='+identity
    },body},env)
  }
  return {db,post,portrait,profile,env}

}
