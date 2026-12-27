import {test,expect} from 'vitest'
import {createCircle,invite,pack,unpack,decide,challenge,cheer,rematch,socialPins,forget} from '../src/circle'
test('decline, expiry, revoked invites, opt-out and invalid codes never create contacts',async()=>{
  const a=await createCircle(),b=await createCircle()
  const msg=invite(a),code=await pack(a,msg)
  expect(a.key.extractable).toBe(false)
  b.paused=true
  await expect(unpack(b,code)).rejects.toThrow()
  b.paused=false
  await expect(unpack(b,code.replace('.friend.','.cheer.'))).rejects.toThrow()
  await expect(unpack(b,await pack(a,{...msg,expires:Date.now()-1}))).rejects.toThrow()
  const reply=decide(b,await unpack(b,code),false)!
  const answer=await pack(b,reply)
  const copy=structuredClone(a)
  copy.invitations=[]
  await expect(unpack(copy,answer)).rejects.toThrow()
  decide(a,await unpack(a,answer),true)
  expect(a.friends).toEqual([])
  expect(b.friends).toEqual([])
  await expect(unpack(a,answer)).rejects.toThrow()
  expect(()=>challenge(a,[b.me])).toThrow()
})
test('removing a contact clears associated challenges and replies',async()=>{
  const a=await createCircle(),b=await createCircle()
  const reply=decide(b,await unpack(b,await pack(a,invite(a))),true)!
  decide(a,await unpack(a,await pack(b,reply)),true)
  challenge(b,[a.me])
  forget(b,a.me,false)
  expect([b.friends,b.rounds,b.replies]).toEqual([[],[],[]])
})
test('signed prompt and duration survive replies, rematches and history across both wire versions',async()=>{
  const host=await createCircle(),guest=await createCircle()
  host.friends.push(guest.me);guest.friends.push(host.me)
  const awards=()=>socialPins(host).filter(a=>a.earned).map(a=>a.key)
  expect(()=>challenge(host,[guest.me],'gratitude',8)).toThrow()
  const original=challenge(host,[guest.me],'gratitude',14)
  expect(()=>rematch(host,original.id)).toThrow()
  const code=await pack(host,cheer(host,original,guest.me))
  const invitation=await unpack(guest,code)
  expect(invitation).toMatchObject({days:14,objective:'gratitude'})
  const reply=decide(guest,invitation,true)!
  expect(socialPins(guest).some(a=>a.key==='guestPin'&&a.earned)).toBe(true)
  await expect(unpack(host,await pack(guest,{...reply,objective:'resetBreak'}))).rejects.toThrow()
  decide(host,await unpack(host,await pack(guest,reply)),true)
  expect(awards()).toEqual(['socialPin','duetPin'])
  const second=rematch(host,original.id)
  expect(second).toMatchObject({objective:'gratitude',days:14,team:[guest.me],yes:[],rematchOf:original.id})
  expect(awards()).not.toContain('againPin')
  for(const round of [second,challenge(host,[guest.me]),challenge(host,[guest.me],'resetBreak',1)]){
    const send=await pack(host,cheer(host,round,guest.me))
    expect(send.startsWith(round.objective?'arena2.':'arena1.')).toBe(true)
    const result=decide(guest,await unpack(guest,send),true)!
    decide(host,await unpack(host,await pack(guest,result)),true)
  }
  expect(awards()).toEqual(['socialPin','duetPin','againPin','mixPin'])
  forget(host,guest.me,true)
  expect(awards()).toEqual([])
})

test('one decline closes manual group invitations and rejects pending contributions',async()=>{
  const host=await createCircle(),a=await createCircle(),b=await createCircle()
  host.friends.push(a.me,b.me)
  a.friends.push(host.me);b.friends.push(host.me)
  const round=challenge(host,[a.me,b.me],'resetBreak',3)
  const respond=async(person:typeof a,yes:boolean)=>{
    const code=await pack(host,cheer(host,round,person.me))
    const reply=decide(person,await unpack(person,code),yes)!
    return pack(person,reply)
  }
  const yes=await respond(b,true)
  const pending=await unpack(host,yes)
  decide(host,await unpack(host,await respond(a,false)),true)
  await expect(unpack(host,yes)).rejects.toThrow()
  expect(()=>decide(host,pending,true)).toThrow()
  expect(()=>cheer(host,round,b.me)).toThrow()
  expect(round.yes).toEqual([])
})
