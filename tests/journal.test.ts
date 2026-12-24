import {eventFor} from '../src/Events'
import {ledger} from '../src/Ledger'
import {test, expect} from 'vitest'
import {journal} from '../src/journal'
import {portrait,sample} from '../src/portrait'
test('award dates survive reordered duplicates and disappear on correction',()=>{
  const leap=new Date(2024,1,29,8).getTime()
  const first=new Date(2024,1,1,8).getTime()
  const lookup=(times:number[])=>journal(portrait(times,new Date(2025,2,1))).earned.map(a=>a.id)
  expect(lookup([first,leap])).toEqual(lookup([leap,first,first]))
  expect(lookup([first,leap])).toEqual(expect.arrayContaining(['leap','bookend']))
  expect(lookup([first])).not.toContain('leap')
})
test('calendar conserves XP and awards on every sample',()=>{
  for(let i=0;i<6;i++) {
    const data=sample(i),book=journal(data)
    expect([...book.history.values()].reduce((s,w)=>s+w.xp,0)).toEqual(data.xp)
    expect(book.awards).toHaveLength(26)
    expect([...book.history.values()].flatMap(w=>w.awards).length).toBe(book.earned.length)
  }
})
test('ledger includes capped days and reconciles rank transitions',()=>{
  const days=Array.from({length:60},(_,i)=>new Date(2025,0,6+i,9).getTime())
  const data=portrait(days,new Date(2026,0,1))
  const rows=ledger(journal(data))
  expect(rows[0]?.total).toBe(data.xp)
  expect(rows.at(-4)?.gain).toBe(0)
  expect(rows.filter(row=>row.promotion==='regular')).toHaveLength(1)
  expect(ledger(journal(portrait([...days,...days],new Date(2026,0,1))))).toEqual(rows)
})
test('weekly editions are stable under replay, gaps, future weeks and corrections',()=>{
  const data=sample(0),book=journal(data)
  const keys=new Set<string>()
  for(const start of book.history.keys()){
    const entry=eventFor(book,start)
    keys.add(entry.key)
    expect(entry.hits!==undefined).toBe(entry.key!=='wild')
    expect(eventFor(book,start)).toEqual(entry)
  }
  expect(keys.size).toBe(4)
  expect(eventFor(book,book.current+7).hits).toBeUndefined()
  book.history.delete(book.current)
  expect(eventFor(book,book.current).hits).toBeUndefined()
})
