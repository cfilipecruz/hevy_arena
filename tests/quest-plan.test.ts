import {test,expect} from 'vitest'
import {calendar} from '../src/questPlan'
import {journal,monday} from '../src/journal'
import {portrait} from '../src/portrait'

const book=(today:number,days:number[])=>journal(portrait(days.map(d=>new Date(2026,2,23+d,9).getTime()),new Date(2026,2,23+today,19)))
test('targets fit the available local dates even over a clock change',()=>{
  const past=[-7,-6,-5,-14,-13,-12]
  expect(calendar(book(5,past))).toMatchObject({ceiling:2,target:2})
  expect(calendar(book(6,past))).toMatchObject({ceiling:1,target:1})
  const sunday=calendar(book(6,[...past,6,6]))
  expect(sunday).toMatchObject({ceiling:1,target:1})
  expect(sunday.slots.some(s=>s.open)).toBe(false)
  const next=calendar(book(7,[...past,6]))
  expect(next.slots.filter(s=>s.open)).toHaveLength(7)
  expect(next.slots[0]?.day).toBe(monday(book(7,[]).today))
})
test('stickers respect available dates, the two-day gap and the first qualifying day',()=>{
  expect(calendar(book(4,[-7]))).toMatchObject({canJoin:true,event:{key:'pause'}})
  expect(calendar(book(5,[-7]))).toMatchObject({canJoin:false})
  expect(calendar(book(6,[-7,5])).canJoin).toBe(false)
  expect(calendar(book(6,[-7,4])).canJoin).toBe(true)
  expect(calendar(book(6,[-7,4,6])).slots[6]).toMatchObject({sticker:true,logged:true,xp:25})
  expect(calendar(book(6,[-7,0,1,2,3])).slots[3]).toMatchObject({sticker:false,logged:true,xp:0})
})
test('elapsed weekdays cannot earn a mirror sticker and a wildcard excludes recent weekdays',()=>{
  const mirror=calendar(book(-1,[-14]))
  expect(mirror).toMatchObject({canJoin:false,event:{key:'mirrorWeek'}})
  const wild=calendar(book(13,[6]))
  expect(wild).toMatchObject({canJoin:false,event:{key:'wild'}})
  expect(calendar(book(12,[6])).slots[5]?.eventSlot).toBe(true)
})
