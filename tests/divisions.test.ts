import {placement} from '../src/divisions'
import {sample} from '../src/portrait'
import {journal} from '../src/journal'
import {changeChoice,restoreChoices} from '../src/choices'
import {expect,test} from 'vitest'
import {privateSeasons,quarter} from '../src/divisions'

test('Monday scoring caps and replays private movement across pauses and corrections',()=>{
  const jan=Date.UTC(2026,0,5)/86400000
  const july=jan+26*7,oct=jan+39*7
  const weeks=Array.from({length:10},(_,i)=>jan+i*7)
  const rows=privateSeasons([...weeks,jan,july,oct,oct+7],oct)
  expect(rows.map(r=>[r.points,r.tier,r.next])).toEqual([[80,0,1],[0,1,1],[10,1,1],[10,1,0]])
  expect(rows[2]?.returning).toBe(true)
  expect(rows[3]?.closed).toBe(false)
  expect(privateSeasons([...weeks.slice(0,5),july],oct).at(-1)?.tier).toBe(0)
  expect(privateSeasons([],oct)).toEqual([expect.objectContaining({key:quarter(oct),points:0,tier:0})])
  expect(quarter(jan-7)).toBe(quarter(jan)-1)
})


test('private trophy requires six weeks and equal capped scores share personal placement',()=>{
  const book=journal(sample(0))
  const rows=privateSeasons(book.history.keys(),book.current)
  const latest=rows.at(-1)!
  expect(placement(latest,[latest,{...latest,key:latest.key-1}])).toMatchObject({place:1,tied:2})
  const pin={kind:'trophy',key:latest.key} as const
  const saved=changeChoice({},pin,book,'')
  expect(saved?.trophy).toBe(latest.key)
  expect(changeChoice({},{kind:'seasonAim',weeks:99},book,'')).toBeUndefined()
  const objective=changeChoice(saved!,{kind:'seasonAim',weeks:6},book,'')!
  expect(objective.seasonTarget?.weeks).toBe(6)
  book.history.clear()
  expect(changeChoice({},pin,book,'')).toBeUndefined()
  expect(restoreChoices(objective,book).trophy).toBeUndefined()
  expect(restoreChoices(objective,{...book,current:book.current+98}).seasonTarget).toBeUndefined()
})
