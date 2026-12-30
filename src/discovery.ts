import type {Snapshot} from './journal'

// Compare non-overlapping samples of equal size, independent of XP or rank.
export function discovery(data:Snapshot){
  if(data.calendar.length<8)return
  const days=data.calendar.slice(-8)
  const windows=[days.slice(0,4),days.slice(4)]
  const bands=['morningBand','middleBand','eveningBand'] as const
  const counts=windows.map(window=>bands.map((_,band)=>
    window.filter(start=>(start.hour<9?0:start.hour<18?1:2)===band).length))
  const [before,after]=counts
  const strongest=bands.map((key,i)=>({key,change:after![i]!-before![i]!}))
    .sort((a,b)=>Math.abs(b.change)-Math.abs(a.change))[0]!
  const label=Math.abs(strongest.change)<2?'steadyTimes':strongest.change>0?'moreStarts':'fewerStarts'
  const code=[data.personality,label,...counts.flat()].join('.')
  return {code,label,band:strongest.key,amount:Math.abs(strongest.change),windows,bands,counts}
}
