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
