import { expect, test } from 'vitest'
import { evaluate, type Activity } from '../src/lab/progression'
const event = (day: number, hour = 7): Activity => ({
  id: String(day), day: '2026-03-' + String(day).padStart(2,'0'), hour, sets:[{ reps:1 }],
})
const run = (events: Activity[]) => evaluate(events,'2026-03-30')
test('empty, warmup, invalid, future days and non-finite effort earn nothing', () => {
  expect(run([{...event(1),sets:[]},{...event(2), sets:[{warmup:true,reps:5},{seconds:Infinity},{meters:0}]},
    event(31),event(32),event(3,24)]).xp).toBe(0)
})
test('credit distinct days, cap Monday weeks and accept duration or distance', () => {
  const days = [{...event(1),sets:[{seconds:1}]},{...event(2),sets:[{meters:1}]},event(3),event(4),event(5)]
  expect(run([...days,{...event(4),id:'extra'}])).toMatchObject({days:5,xp:235,level:2})
  expect(run(days).missions.every(m => !m.progress)).toBe(true)
})
test('replays, edited effort and tombstones rebuild awards', () => {
  const days = [event(1),event(1),event(20)]
  expect(run(days).achievements).toContain('encore')
  expect(run([...days,{...event(1),deleted:true},{...event(20),sets:[]}]).achievements).toEqual([])
})
test('identity requires evidence and shifts with the last twelve active days', () => {
  const days = Array.from({length:16},(_,i)=>event(i+1,i<4?7:19))
  expect(run(days.slice(0,3)).personality).toBe('forming')
  expect(run(days.slice(0,4)).personality).toBe('dawn')
  expect(run(days)).toMatchObject({personality:'night',matches:12,sample:12})
  expect(run([1,7,8,14].map(d=>event(d,12))).personality).toBe('weekend')
})
