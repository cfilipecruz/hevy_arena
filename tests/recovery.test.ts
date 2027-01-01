import {readFileSync,readdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {expect,test} from 'vitest'
import type {Bindings} from '../worker/connection'
import {removeConnection} from '../worker/profile'

const migrations=readdirSync('migrations').filter(file=>file.endsWith('.sql')).sort()
function apply(db:DatabaseSync,version:number){
  const name=migrations.find(file=>file.startsWith(String(version).padStart(4,'0')+'_'))
  if(!name)throw new Error('Missing migration '+version)
  db.exec(readFileSync('migrations/'+name,'utf8'))
}
function connection(db:DatabaseSync,owner:string,session=owner){
  db.prepare("INSERT INTO connections(account,session,credentials,refresh_at,expires) VALUES (?,?, 'fixture',0,unixepoch()+600)").run(owner,session)
}

test('upgrading interrupted audits marks only the owner with a staged snapshot',()=>{
  using db=new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys=ON')
  for(let n=1;n<=13;n++)apply(db,n)
  connection(db,'importing')
  connection(db,'ordinary')
  db.exec(`UPDATE connections SET page=3;
    INSERT INTO import_audits VALUES('importing',11);
    INSERT INTO import_starts VALUES('importing','fixture',1122,1)`)
  apply(db,14)
  expect(db.prepare('SELECT page,import_mode FROM connections ORDER BY account').all())
    .toEqual([{page:3,import_mode:'counted'},{page:3,import_mode:'direct'}])
  expect(db.prepare('SELECT count(*) AS n FROM import_starts').get()?.n).toBe(1)
  db.exec("DELETE FROM import_audits WHERE session='importing'")
  expect(db.prepare("SELECT import_mode FROM connections WHERE session='importing'").get()?.import_mode).toBe('direct')
  expect(db.prepare('SELECT * FROM import_starts').all()).toHaveLength(0)
  expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([])
})

test('upgrading an interrupted pilot preserves unknown evidence, ownership and the checkpoint',()=>{
  using db=new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys=ON')
  for(let n=1;n<=4;n++)apply(db,n)
  connection(db,'first')
  connection(db,'second')
  db.exec(`UPDATE connections SET page=4,events_page=2,events_started=1000 WHERE session='first';
    INSERT INTO activity VALUES ('first','row',1234),('second','row',1234);
    INSERT INTO activity_changes VALUES ('first','row',NULL);
    INSERT INTO workout_events(session,workout,encrypted_id) VALUES('first','pending','fixture')`)
  for(let n=5;n<=7;n++)apply(db,n)
  db.exec(`INSERT INTO credentials(session,digest,award,tier,version,earned,evidence)
    VALUES('first','fixture','debut',0,1,1,'[]')`)
  for(const file of migrations.slice(7))db.exec(readFileSync('migrations/'+file,'utf8'))
  expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([])
  expect(db.prepare('PRAGMA quick_check').get()?.quick_check).toBe('ok')
  expect(db.prepare('SELECT page,events_page,events_started FROM connections WHERE session=?').get('first'))
    .toMatchObject({page:4,events_page:2,events_started:1000})
  expect(db.prepare('SELECT eligible FROM activity').all()).toEqual([{eligible:null},{eligible:null}])
  expect(db.prepare('SELECT started,eligible FROM activity_changes').get()).toEqual({started:null,eligible:null})
  expect(db.prepare('SELECT * FROM workout_events').all()).toHaveLength(1)
  expect(db.prepare('SELECT * FROM credentials').all()).toHaveLength(1)
  expect(db.prepare('SELECT * FROM retained_receipts').all()).toHaveLength(0)
  expect(db.prepare('SELECT * FROM receipt_publications').all()).toHaveLength(0)
  db.exec("UPDATE activity SET eligible=1 WHERE session='first'")
  expect(db.prepare('SELECT evidence_revision FROM connections ORDER BY account').all())
    .toEqual([{evidence_revision:1},{evidence_revision:0}])
})

test('a failed account erase rolls back every private dependency and a retry is isolated and idempotent',async()=>{
  using db=new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys=ON')
  for(const file of migrations)db.exec(readFileSync('migrations/'+file,'utf8'))
  for(const name of ['first','second'])connection(db,name)
  db.exec(`INSERT INTO activity SELECT session,'workout',1234,1 FROM connections;
    INSERT INTO activity_changes SELECT session,'pending',NULL,NULL FROM connections;
    INSERT INTO workout_events(session,workout,encrypted_id) SELECT session,'pending','fixture' FROM connections;
    INSERT INTO import_audits(session,expected) SELECT session,1 FROM connections;
    INSERT INTO import_starts SELECT session,'workout',1234,0 FROM connections;
    INSERT INTO private_profiles(account,language,guidance) SELECT account,'en',1 FROM connections;
    INSERT INTO vault_limits SELECT session,'UTC',0,0 FROM connections;
    INSERT INTO credentials(session,digest,award,tier,version,earned,evidence)
      SELECT session,session,'debut',0,1,1,'[]' FROM connections;
    INSERT INTO retained_receipts(account,digest,award,tier,version,earned,issued,evidence,zone,connected)
      SELECT account,session,'debut',0,1,1,1,'[]','UTC',1 FROM connections;
    INSERT INTO receipt_publications(digest,lookup,alias)
      SELECT session,printf('%064d',rowid),'fixture' FROM connections;
    CREATE TRIGGER interrupt_delete BEFORE DELETE ON connections
      BEGIN SELECT RAISE(ABORT,'interruption'); END;`)
  const env={DB:{
    prepare(sql:string){
      const stmt=db.prepare(sql)
      return {bind:(...args:(string|number)[])=>({first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})})}
    },
    batch(statements:{run():unknown}[]){
      db.exec('BEGIN')
      try{
        const results=statements.map(stmt=>stmt.run())
        db.exec('COMMIT')
        return results
      }catch(error){db.exec('ROLLBACK');throw error}
    }
  }} as unknown as Bindings
  const tables=['connections','activity','activity_changes','workout_events','import_audits','import_starts',
    'private_profiles','vault_limits','credentials','retained_receipts','receipt_publications']
  const owners=()=>tables.map(table=>{
    const field=table==='receipt_publications'?'digest':table==='private_profiles'||table==='retained_receipts'?'account':'session'
    return db.prepare('SELECT '+field+' AS owner FROM '+table+' ORDER BY owner').all().map(row=>row.owner)
  })
  const lease=Number(db.prepare('UPDATE connections SET busy_until=unixepoch()+90 WHERE session=? RETURNING busy_until').get('first')?.busy_until)
  expect(await removeConnection(env,'first',lease+10)).toBe(false)
  await expect(removeConnection(env,'first',lease)).rejects.toThrow('interruption')
  expect(db.prepare('SELECT expires>unixepoch() AS live FROM connections WHERE session=?').get('first')?.live).toBe(1)
  for(const rows of owners())expect(rows).toEqual(['first','second'])
  db.exec('DROP TRIGGER interrupt_delete')
  expect(await removeConnection(env,'first',lease)).toBe(true)
  await removeConnection(env,'first')
  for(const rows of owners())expect(rows).toEqual(['second'])
  expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([])
  expect(db.prepare('PRAGMA integrity_check').get()?.integrity_check).toBe('ok')
})
