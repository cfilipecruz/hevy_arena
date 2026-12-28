import {test,expect} from 'vitest'
import {exercises,sampleSets,seasons,suggested,countFor} from '../src/discovery'
import {journal,monday} from '../src/journal'
import {sample} from '../src/portrait'
import {threshold} from '../src/lab/progression'

test('records compare load then reps, group duplicate days and exclude future sets',()=>{
  const sets=sampleSets([1,2,3,4,5,6,7])
  const press=sets[0]!
  const [leader]=exercises([...sets.reverse(),{...press,reps:9},{...press,kg:200,day:9}],7)
  expect(leader).toMatchObject({lift:'press',record:{kg:40,day:7},trend:'rising',improvements:1})
  expect(leader?.log).toHaveLength(7)
  expect(exercises(sets,35).find(s=>s.lift==='row')).toMatchObject({quiet:true,trend:'steady'})
  expect(exercises([],1)).toEqual([])
})

test('placement survives an empty quarter, then drops one after sparse activity',()=>{
  const book=journal(sample(0))
  const day=(month:number)=>monday(Date.UTC(2025,month,8)/86400000)
  const week=[...book.history.values()][0]!
  const starts=[...Array.from({length:6},(_,i)=>day(0)+7*i),day(6)]
  const result=seasons({...book,first:starts[0],current:day(9),history:new Map(starts.map(start=>[start,{...week,start}]))})
  expect(result.map(s=>s.division)).toEqual([0,0,1,1])
  expect(result[1]?.credit).toBe(1)
  expect(seasons(journal(sample(5)))).toHaveLength(1)
})

test('personal suggestions use only earlier weeks and count distinct days',()=>{
  const book=journal(sample(0))
  const sets=sampleSets([...book.history.values()].flatMap(w=>w.days))
  expect(suggested(book,sets,book.current,'press')).toBe(2)
  expect(suggested(book,sets,book.current,'squat')).toBe(1)
  expect(countFor(book,sets.concat(sets),book.current,'press')).toBe(2)
})

test('replay existing level unlocks across sample calendars',()=>{
  for(const index of [0,4,5,7]){
    const data=sample(index)
    expect(data.xp).toBeGreaterThanOrEqual(threshold(data.level))
    expect(data.xp).toBeLessThan(threshold(data.level+1))
    expect(seasons(journal(data)).every(q=>q.target>=6&&q.target<=8)).toBe(true)
  }
})
