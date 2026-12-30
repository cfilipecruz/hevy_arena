import {test,expect} from 'vitest'
import {journal} from '../src/journal'
import {portrait} from '../src/portrait'
import {applyPurchase,rewards} from '../src/rewardBook'

test('credits replay once per event and corrections suspend and restore the same receipt',()=>{
  const weeks=Array.from({length:15},(_,i)=>Date.UTC(2026,0,5+i*7,12))
  const now=new Date(Date.UTC(2026,4,1))
  const book=journal(portrait([...weeks,...weeks],now))
  const purchase={kind:'redeem',item:'emberFrame'} as const
  const receipt=applyPurchase(book,undefined,purchase)!
  expect(receipt.purchases).toHaveLength(1)
  expect(rewards(book).balance).toBeLessThanOrEqual(15)
  expect(applyPurchase(book,receipt,purchase)).toBeUndefined()
  expect(applyPurchase(book,receipt,{kind:'wearFrame',item:'auroraFrame'})).toBeUndefined()
  const profile=applyPurchase(book,receipt,{kind:'wearFrame',item:purchase.item})!
  const revised=journal(portrait([],now))
  expect(rewards(revised,profile).worn).toBeUndefined()
  expect(rewards(revised,profile).balance).toBe(-2)
  expect(applyPurchase(revised,profile,{kind:'redeem',item:'auroraFrame'})).toBeUndefined()
  expect(rewards(book,profile).worn?.id).toBe(purchase.item)
  expect(rewards(book,profile).balance).toBe(rewards(book).balance-2)
})
