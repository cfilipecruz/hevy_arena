import {test,expect} from 'vitest'
import {journal,monday} from '../src/journal'
import {portrait} from '../src/portrait'
import {standing,seasons,exhibition} from '../src/seasons'
import {threshold,rankFor} from '../src/lab/progression'

const start=Date.UTC(2026,0,5)/86400000
const simulate=(days:number[],at:number)=>{
  const data=portrait(days.map(d=>(start+d)*86400000),new Date((start+at)*86400000),'UTC')
  return {...seasons(journal(data)),xp:data.xp,rank:data.rank}
}
test('beginners and veterans get the same placement with the same season evidence',()=>{
  const past=Array.from({length:130},(_,i)=>-7*(i+1))
  const beginner=simulate([0],1),veteran=simulate([...past,0],1)
  expect(beginner.now).toEqual(veteran.now)
  expect(veteran.xp).toBeGreaterThan(beginner.xp)
  expect(veteran.past.length).toBeGreaterThan(0)
  expect(simulate([],0).now.weeks).toBe(0)
})
test('grace, pause, recovery and a clean reset preserve lifetime progress',()=>{
  const days=[0,7,14,21,28]
  const initial=simulate(days,28)
  expect(simulate(days,55).now.inactive).toBe(false)
  const paused=simulate(days,56)
  expect(paused.now.inactive).toBe(true)
  expect(paused.now.points).toBe(initial.now.points)
  expect(simulate([...days,57],57).now.inactive).toBe(false)
  expect(simulate(days,90).now.id).toBe(initial.now.id)
  const reset=simulate(days,91)
  expect(reset.now.points).toBe(0)
  expect(reset.past[0]?.points).toBe(initial.now.points)
  expect(reset.xp).toBe(initial.xp)
  expect(reset.rank).toBe(initial.rank)
})
test('duplicates, concentrated activity and event farming cannot replace returning weeks',()=>{
  const regular=Array.from({length:12},(_,i)=>7*i)
  const busy=Array.from({length:84},(_,i)=>i)
  const elite=simulate(regular,83)
  expect(elite.now.division).toBe('afterglow')
  expect(simulate([...regular,...regular],83)).toEqual(elite)
  expect(simulate(busy,83).now.points).toBeLessThanOrEqual(144)
  expect(simulate(Array(300).fill(0),0).now.points).toBeLessThanOrEqual(12)
  expect(standing(new Set([start,start-7,start+7,start+1]),monday(start)).points).toBe(10)
  expect(exhibition(false,true).team).toBe(11)
  expect(exhibition(true,false).team).toBe(10)
  expect(threshold(2)).toBe(100)
  expect(rankFor(35)).toBe('foundry')
})
test('placement lasts one active week and edition access follows corrected history',()=>{
  const days=Array.from({length:10},(_,i)=>-7*(i+1))
  expect(simulate([...days,0],1)).toMatchObject({placed:true,now:{points:10},editions:[{weeks:10}]})
  expect(simulate([...days,0,7],8).placed).toBe(false)
  expect(simulate([...days,0],28).placed).toBe(false)
  expect(simulate([0],1)).toMatchObject({placed:false,editions:[]})
})
