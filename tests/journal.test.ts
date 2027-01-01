import {album} from '../src/Collection'
import {confirmed} from '../worker/medalEvidence'
import {comparison} from '../src/Weeks'
import {eventFor} from '../src/Events'
import {ledger} from '../src/Ledger'
import {test, expect} from 'vitest'
import {privateCatalog} from '../worker/privateMedals'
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
  for(let i=0;i<8;i++) {
    const data=sample(i),book=journal(data)
    expect([...book.history.values()].reduce((s,w)=>s+w.xp,0)).toEqual(data.xp)
    expect(book.awards).toHaveLength(105)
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
test('purple requires elapsed anniversaries and distributed weeks, even with duplicates',()=>{
  const base=(n:number,step:number)=>Array.from({length:n},(_,i)=>new Date(2020,0,6+i*step,8).getTime())
  const purple=(times:number[])=>journal(portrait(times,new Date(2026,4,1))).earned.filter(x=>x.tier===3&&!x.family).map(x=>x.id)
  expect(purple(base(1095,1))).toEqual([])
  expect(purple(base(150,14))).toEqual(['museum'])
  expect(purple(base(158,7))).toEqual(['keeper'])
  const long=base(211,7)
  expect(purple([...long,...long])).toEqual(['dynasty','keeper'])
  expect(purple(long.slice(0,155))).toEqual([])
})
test('surprises distinguish a short break, a long return and a return that sticks',()=>{
  const ids=(days:number[])=>journal(portrait(days.map(d=>new Date(2024,0,1+d,8).getTime()),new Date(2025,0,1))).earned.map(x=>x.id)
  expect(ids([0,14])).not.toContain('nap')
  expect(ids([0,14,21])).toContain('nap')
  expect(ids([0,175])).not.toContain('ticket')
  expect(ids([0,182])).toContain('ticket')
})
test('personal comparisons exclude the open week, prevent overlap and respect missing evidence',()=>{
  const book=journal(sample(0))
  expect(comparison(book,4,4)).toMatchObject({matched:true,before:4,after:4})
  expect(comparison(book,4,4,book.current+7).matched).toBe(false)
  expect(comparison(book,8,2).ready).toBe(false)
  expect(comparison(book,8,2).former).toBe(book.current-112)
  expect(comparison(journal(sample(5)),2,2).ready).toBe(false)
  book.history.delete(book.current-7)
  expect(comparison(book,2,2)).toMatchObject({matched:false,before:2,after:1})
})
test('museum needs both a fifth anniversary and 48 separate active months',()=>{
  const months=Array.from({length:61},(_,i)=>new Date(2020,i,1,10).getTime())
  const earned=(times:number[])=>journal(portrait(times,new Date(2026,1,1))).earned.some(a=>a.id==='museum')
  expect(earned(months.slice(0,60))).toBe(false)
  expect(earned([...months.slice(0,46),months[60]!])).toBe(false)
  expect(earned([...months.slice(0,47),months[60]!])).toBe(true)
})
test('stages preserve dates and never multiply daily credit or survive lost evidence',()=>{
  const days=Array.from({length:80},(_,i)=>new Date(2023,0,1+7*i,10).getTime())
  const build=(times:number[])=>journal(portrait(times,new Date(2026,1,1)))
  const data=build(days)
  const family=(b:typeof data)=>b.earned.filter(a=>a.family==='odometer')
  expect(family(data).map(a=>a.atUnlock)).toEqual([75,25])
  expect(family(data)[0]?.date).toBe([...data.history.values()][74]?.days[0])
  expect(family(build(days.slice(0,74)))).toHaveLength(1)
  expect(family(build([...days,...days]))).toEqual(family(data))
  expect(data.collected.filter(a=>a.family==='odometer')).toHaveLength(1)
  expect(new Set(data.awards.map(a=>a.id)).size).toBe(data.awards.length)
  expect([...data.history.values()].at(-1)?.total).toBe(8000)
})
test('optional dates use local days and count a repeated session once',()=>{
  const d=new Date(2025,11,25,0,1).getTime()
  const records=journal(portrait([d,d],new Date(2026,0,1)))
  expect(records.earned.filter(a=>a.id==='parcel')).toHaveLength(1)
  expect(records.earned.some(a=>a.id==='confetti')).toBe(false)
})
test('event set uses first hit and week boundaries, without awarding a gap on debut',()=>{
  const data=sample(0),b=journal(data)
  expect(b.earned.some(a=>a.id==='megaphone')).toBe(false)
  const start=new Date(2025,0,6,12).getTime()
  const followed=journal(portrait([start,start+35*86400000],new Date(2025,3,1)))
  const comeback=followed.earned.find(a=>a.id==='megaphone')
  expect(comeback?.date).toBe([...followed.history.values()][1]?.days[0])
  for(const a of b.earned.filter(a=>a.group==='eventSet'&&a.id!=='origami')){
    expect([...b.history.keys()].some(week=>eventFor(b,week).hits===a.date)).toBe(true)
  }
})

test('every visible family has four ordered stages and preserves original unlocks',()=>{
  for(let i=0;i<8;i++){
    const book=journal(sample(i))
    const cards=album(book)
    const publicCards=cards.filter(c=>!privateCatalog.some(([id])=>id===c.base.id))
    expect(publicCards).toHaveLength(59)
    expect(book.awards).toHaveLength(105)
    const originals=cards.flatMap(c=>c.stages.filter(a=>!('repeat' in a)))
    expect(originals.map(a=>[a.id,a.date])).toEqual(expect.arrayContaining(book.awards.map(a=>[a.id,a.date])))
    expect(originals).toHaveLength(book.awards.length)
    const unlocked=new Set<string>()
    for(const card of cards){
      expect(card.stages.map(a=>a.tier)).toEqual([0,1,2,3])
      const dates=card.stages.map(a=>a.date??Infinity)
      expect(dates).toEqual([...dates].sort((a,b)=>a-b))
      for(const s of card.stages)if(s.date!==undefined)unlocked.add(s.id)
    }
    expect(unlocked).toEqual(new Set(book.earned.map(a=>a.id)))
  }
})

test('continuation counts later qualifying weeks once and allows breaks',()=>{
  const start=new Date(2024,0,1,7)
  const day=(i:number,hour=7)=>new Date(2024,0,1+i,hour).getTime()
  const records=[...Array.from({length:8},(_,i)=>day(i)),day(8),day(14,15),day(21),day(28),day(35),day(42)]
  const path=(times:number[])=>album(journal(portrait(times,new Date(2025,2,1)))).find(c=>c.base.motif==='rise')!
  const weekly=Array.from({length:60},(_,i)=>day(i*7))
  expect(path(weekly.slice(0,59)).current?.tier).toBe(2)
  expect(path(weekly).current?.tier).toBe(3)
  const original=path(records)
  expect(original.stages[0]?.date).toBe(Date.UTC(2024,0,8)/86400000)
  expect(original.stages[1]?.date).toBe(Date.UTC(2024,1,12)/86400000)
  expect(path(records.slice(0,-1)).current?.tier).toBe(0)
  expect(path([...records,start.getTime()].reverse()).stages).toEqual(original.stages)
})

test('discovery response carries only confirmed artwork and rules',()=>{
  expect(confirmed(sample(5))).toEqual({earned:[],art:{},en:{},'pt-PT':{},es:{},fr:{},de:{}})
  const found=confirmed(sample(7))
  expect(found.earned.length).toBeGreaterThan(0)
  expect(Object.keys(found.art).sort()).toEqual(found.earned.map(a=>a.motif).sort())
  for(const a of found.earned){
    expect(a.date).toBeDefined()
    for(const lang of ['en','pt-PT','es','fr','de'] as const){
      expect(found[lang][a.motif+'Info']).toBeTruthy()
      expect(Object.keys(found[lang]).sort()).toEqual(Object.keys(found.en).sort())
    }
    expect(decodeURIComponent(found.art[a.motif]!)).toContain('<svg')
  }
})
