import {test,expect} from 'vitest'
import {exerciseEvidence} from '../worker/exerciseEvidence'
import {creditedDays} from '../src/discovery'

test('exercise boundary drops warmups, normalizes pounds, requires current authorized evidence',()=>{
  const days=new Set([100])
  const input={consent:'exercise-records-v1',settled:true,version:4,rows:[
    {day:100,movements:[{variant:'press',unit:'lb',sets:[
      {kind:'warmup',weight:200,repetitions:1},
      {kind:'working',weight:100,repetitions:5},
      {kind:'working',weight:100,repetitions:6}
    ]}]}
  ]} as const
  expect(exerciseEvidence(undefined,4,days)).toBeNull()
  expect(exerciseEvidence(input,3,days)).toBeNull()
  expect(exerciseEvidence(input,4,new Set())).toBeNull()
  expect(exerciseEvidence(input,4,days)).toEqual([{day:100,lift:'press',kg:45.36,reps:6}])
})

test('weekday and weekend challenges settle independently and reject fictitious scores',()=>{
  const now=Date.UTC(2026,1,16,10)
  const data=accountPortrait([10,14,15].map(day=>Date.UTC(2026,1,day,10)), 'UTC',now)
  const book=journal(data)
  const start=book.current-7
  expect(creditedDays(book,start,'weekdays')).toHaveLength(1)
  expect(creditedDays(book,start,'weekendDays')).toHaveLength(2)
  const challenge={field:'challenge',start,objective:'weekendDays',goal:2}
  const attempts=applyProgress(initialProgress(),book,challenge)!
  expect(project(book,data.level,attempts).completed[0]).toMatchObject({count:2,completed:start+6})
  expect(applyProgress(attempts,book,{...challenge,goal:3})).toBeNull()
  expect(applyProgress(attempts,book,{...challenge,start:start+7,completed:123})?.attempts).toHaveLength(2)
})

import {accountPortrait,project,initialProgress,correct,applyProgress} from '../src/account'
import {journal,monday} from '../src/journal'

test('one timezone, one credit per eligible day and no simulated facts',()=>{
  const now=Date.UTC(2026,1,16,2)
  const data=accountPortrait([now-1,now-1,now+1], 'America/New_York',now)
  const book=journal(data)
  expect(book.current).toBe(monday(Date.UTC(2026,1,15)/86400000))
  expect(data.days).toBe(1)
  const state=initialProgress()
  expect(applyProgress(state,book,{field:'challenge',objective:'press',start:book.current,goal:1})).toBeNull()
  const plan=applyProgress(state,book,{field:'challenge',objective:'attendance',start:book.current,goal:1})!
  expect(project(book,data.level,plan).pins).toContain('stamp')
  const gone=accountPortrait([], 'America/New_York',now)
  const facts=project(journal(gone),gone.level,plan)
  expect(correct({...plan,pin:'stamp'},facts).pin).toBe('none')
  expect(facts.completed[0]?.completed).toBeNull()
})
