import {test,expect} from 'vitest'
import {createPractice,finished,invite,play} from '../src/team'

test('practice requires consent and can count each turn only once',()=>{
  const state=invite(0)
  expect(play(state,'1','done',0)).toBe(state)
  expect(play(state,'1','rematch',0)).toBe(state)
  const joined=play(state,'1','join',1)
  expect(play(joined,'1','decline',2)).toBe(joined)
  const won=play(joined,'1','done',2)
  expect(won.rounds[0]).toMatchObject({progress:2,total:2,status:'done'})
  expect(play(won,'1','done',3)).toBe(won)
  const replay=play(won,'1','rematch',4)
  expect(replay.rounds[0]).toMatchObject({progress:1,total:2,id:'2',status:'joined'})
  expect(replay.rounds[1]).toEqual(won.rounds[0])
})

test('practice excludes unlisted teammates and stops at decline or deadline',()=>{
  const state=invite(0)
  expect(finished(state.rounds[0]!,86400000)).toBe(true)
  expect(play(state,'1','join',86400000)).toBe(state)
  const declined=play(state,'1','decline',12)
  expect(play(declined,'1','join',24)).toBe(declined)
  for(const team of [[],['toast','toast'],['other']]){
    expect(createPractice(state,{days:1,objective:'resetBreak',team},0)).toBe(state)
  }
  const created=createPractice(state,{days:3,objective:'gratitude',team:['toast','orbit']},0)
  expect(created.rounds[0]).toMatchObject({total:3,progress:2,deadline:259200})
})
