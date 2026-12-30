import {codeResults,socialAwards} from '../src/socialAwards'
import {test,expect} from 'vitest'
import {createCircle,invite,pack,unpack,decide,challenge,forget} from '../src/circle'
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


test('a unanimous pair earns a medal and a full group earns one retractable trophy',async()=>{
  const circle=await createCircle()
  const [b,c]=await Promise.all([createCircle(),createCircle()])
  circle.friends=[b.me,c.me]
  const award=()=>socialAwards(circle.friends.length,codeResults(circle))
  const pair=challenge(circle,[b.me])
  pair.yes.push(b.me)
  expect(award().cups.length).toBe(0)
  expect(award().pins[1].value).toBe(1)
  const team=challenge(circle,[b.me,c.me])
  team.yes.push(b.me,c.me)
  expect(award().cups.map(row=>row.id)).toEqual([team.id])
  forget(circle,c.me,true)
  expect(award().cups.length).toBe(0)
})
