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
