import {readFileSync} from 'node:fs'
import {test,expect} from 'vitest'
import type {D1Database} from '@cloudflare/workers-types'
import {setup,cookie,other} from './privateFixture'
import {purgeInactive} from '../worker/retention'

test('operator erasure requires disconnected account and current consent',async()=>{
  const {db,profile}=await setup()
  const {version}=await (await profile({action:'enable',version:0})).json()
  await profile({action:'enable',version:0},other)
  const statement=db.prepare(readFileSync('erasure.sql','utf8'))
  const erase=(account:string,expected=version)=>statement.get({account,version:expected})
  expect(erase(cookie)).toBeUndefined()
  db.exec('UPDATE connections SET expires=0; DELETE FROM connections')
  expect(erase(cookie,version+1)).toBeUndefined()
  expect(erase('unknown')).toBeUndefined()
  expect(erase(cookie)).toEqual({removed:1})
  expect(erase(cookie)).toBeUndefined()
  expect(db.prepare('SELECT account FROM private_progress').all()).toEqual([{account:other}])
})

test('only authenticated profile use refreshes inactivity independently of training',async()=>{
  const {db,profile,env}=await setup()
  const database=env.DB as unknown as D1Database
  await profile({action:'enable',version:0})
  await profile({action:'enable',version:0},other)
  db.exec("UPDATE private_progress SET last_visit=unixepoch('now','-12 months','floor')")
  expect(await purgeInactive(database)).toBe(0)
  await expect(purgeInactive(database,0)).rejects.toThrow()
  await expect(purgeInactive(database,11)).rejects.toThrow()
  expect((await profile({generation:'0'.repeat(32)},other)).status).toBe(409)
  expect((await profile()).status).toBe(200)
  db.exec('UPDATE activity SET started=started+1000')
  expect(await purgeInactive(database,13)).toBe(0)
  expect(await purgeInactive(database,12)).toBe(1)
  expect(db.prepare('SELECT account FROM private_progress').all()).toEqual([{account:cookie}])
})

test('quarantined recovery excludes erased accounts, stale credentials and changed consent',async()=>{
  const live=await setup()
  const restored=await setup()
  for(const user of [cookie,other])await live.profile({action:'enable',version:0},user)
  const snapshot=live.db.prepare('SELECT * FROM private_progress').all()
  const insert=restored.db.prepare('INSERT INTO private_progress(account,version,zone,state,updated,last_visit) VALUES (?,?,?,?,?,?)')
  for(const row of snapshot)insert.run(row.account!,row.version!,row.zone!,row.state!,row.updated!,row.last_visit!)
  live.db.exec('UPDATE connections SET expires=0; DELETE FROM connections')
  const version=snapshot.find(row=>row.account===cookie)!.version!
  expect(live.db.prepare(readFileSync('erasure.sql','utf8')).get({account:cookie,version})).toEqual({removed:1})
  const survivors=live.db.prepare('SELECT account,version FROM private_progress').all()
  const db=restored.db
  db.exec('BEGIN; UPDATE connections SET expires=0; DELETE FROM connections; DELETE FROM oauth_states')
  expect(db.prepare('SELECT count(*) AS n FROM activity').get()?.n).toBe(0)
  const replay=db.prepare(readFileSync('recovery.sql','utf8'))
  expect(()=>replay.run()).toThrow()
  expect(()=>replay.run({survivors:'{}'})).toThrow()
  expect(db.prepare('SELECT count(*) AS n FROM private_progress').get()?.n).toBe(2)
  const manifest={survivors:JSON.stringify(survivors)}
  expect(replay.run(manifest).changes).toBe(1)
  expect(replay.run(manifest).changes).toBe(0)
  expect(db.prepare('SELECT account,version FROM private_progress').all()).toEqual(survivors)
  for(const table of ['connections','activity','oauth_states']){
    expect(db.prepare('SELECT count(*) AS n FROM '+table).get()?.n).toBe(0)
  }
  db.exec('COMMIT')
  expect(replay.run({survivors:JSON.stringify([{account:other,version:0}])}).changes).toBe(1)
})
