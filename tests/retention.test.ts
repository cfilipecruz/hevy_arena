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
  db.exec('UPDATE private_progress SET last_visit=unixepoch()-90*86400')
  expect(await purgeInactive(database)).toBe(0)
  await expect(purgeInactive(database,0)).rejects.toThrow()
  expect((await profile({generation:'0'.repeat(32)},other)).status).toBe(409)
  expect((await profile()).status).toBe(200)
  db.exec('UPDATE activity SET started=started+1000')
  expect(await purgeInactive(database,91)).toBe(0)
  expect(await purgeInactive(database,90)).toBe(1)
  expect(db.prepare('SELECT account FROM private_progress').all()).toEqual([{account:cookie}])
})
