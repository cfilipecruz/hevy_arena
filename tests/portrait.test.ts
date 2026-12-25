import { test, expect } from 'vitest'
import { eligibility } from '../worker/eligibility'
import { portrait } from '../src/portrait'

test('empty logs, warmups and invalid evidence cannot earn a medal',()=>{
  const flag = (sets:unknown[])=>eligibility({exercises:[{sets}]})
  expect(flag([])).toBe(0)
  expect(flag([{type:'warmup',reps:8},{type:'normal',distance_meters:0}])).toBe(0)
  expect(flag([{type:'unknown',reps:4}])).toBeNull()
  expect(eligibility({})).toBeNull()
  expect(flag([{type:'normal',duration_seconds:30}])).toBe(1)
  expect(flag([{type:'failure',distance_meters:100}])).toBe(1)
})

test('ignore future starts even within the same day, group days in device time',()=>{
  const at=(d:number,h:number)=>new Date(2026,1,d,h).getTime()
  const now=new Date(at(4,11))
  const history=[at(1,8),at(1,18),at(2,7),at(3,8),at(4,12)]
  expect(portrait(history,now)).toMatchObject({personality:'forming',days:3})
  expect(portrait([...history,at(4,10)],now)).toMatchObject({personality:'dawn',matches:3,days:4})
})

test('recent history changes identity and deletion restores the prior result',()=>{
  const now=new Date(2026,1,1)
  const days=Array.from({length:24},(_,i)=>new Date(2026,0,i+1,i<12?8:19).getTime())
  const first=portrait(days.slice(0,12),now)
  expect(first.personality).toBe('dawn')
  expect(portrait(days.slice(0,17),now).personality).toBe('freestyle')
  expect(portrait(days.slice(0,20),now).personality).toBe('night')
  const last=portrait(days,now)
  expect(last.xp).toBe(last.credits.reduce((sum,c)=>sum+c.value*c.count,0))
  expect(portrait(days.reverse().slice(12),now)).toEqual(first)
})
test('eleven daytime starts explain Day Shift, with 18:00 counted as evening',()=>{
  const times=Array.from({length:12},(_,i)=>new Date(2026,1,i+1,i===11?18:i%2?9:17).getTime())
  const p=portrait(times,new Date(2026,2,1))
  expect(p).toMatchObject({personality:'daylight',matches:11,sample:12})
  expect(p.evidence.find(row=>row.id==='night')?.matches).toBe(1)
})
test('Lisbon summer time, local midnight and an actual shift in training cadence',()=>{
  const days=Array.from({length:12},(_,i)=>Date.UTC(2026,6,i*2+1,13))
  const now=new Date('2026-07-26T23:55:00Z')
  const result=portrait(days,now,'Europe/Lisbon')
  expect(result).toMatchObject({personality:'daylight',pace:{afternoon:12,recent:12,active:4,rhythm:'steadyPace'}})
  expect(portrait(days,now,'Asia/Tokyo').personality).toBe('night')
  expect(portrait([Date.UTC(2026,6,25,23),Date.UTC(2026,6,26,2)],now,'Europe/Lisbon').days).toBe(1)
  expect(portrait(days,new Date('2026-10-10'),'Europe/Lisbon').pace.rhythm).toBe('pastPace')
})
