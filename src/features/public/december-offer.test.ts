import {describe,it,expect} from 'vitest'
import {DECEMBER_OFFER,decemberOfferActive} from './december-offer'
import {DECEMBER_2026,decemberCheckoutEligibility} from '../../../supabase/functions/stripe-billing/december-offer'

describe('December campaign',()=>{
 it('uses the same exact London window on the site and at checkout',()=>{
  expect(Date.parse(DECEMBER_OFFER.startsAt)).toBe(DECEMBER_2026.startsAt)
  expect(Date.parse(DECEMBER_OFFER.endsAt)).toBe(DECEMBER_2026.endsAt)
  expect(decemberOfferActive(DECEMBER_2026.startsAt-1)).toBe(false)
  expect(decemberOfferActive(DECEMBER_2026.startsAt)).toBe(true)
  expect(decemberOfferActive(DECEMBER_2026.endsAt-1)).toBe(true)
  expect(decemberOfferActive(DECEMBER_2026.endsAt)).toBe(false)
 })
 it('limits checkout to three paid plans and stops automatically',()=>{
  for(const plan of ['starter','growth','business'])expect(decemberCheckoutEligibility({sandbox:false,plan,now:DECEMBER_2026.startsAt})).toEqual({id:'late-december-2026',couponId:'vimbre_late_december_2026_live'})
  for(const plan of ['free','enterprise'])expect(decemberCheckoutEligibility({sandbox:false,plan,now:DECEMBER_2026.startsAt})).toBeNull()
  expect(decemberCheckoutEligibility({sandbox:false,plan:'starter',now:DECEMBER_2026.endsAt})).toBeNull()
 })
})
