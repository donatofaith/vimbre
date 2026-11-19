import {describe,it,expect} from 'vitest'
import {CYBER_MON_2026,cyberCheckoutEligibility,isValidCyberCoupon} from './cyber-monday'
const check=(now:number,enabled=true)=>cyberCheckoutEligibility({sandbox:false,enabled,couponId:'cyber_monday_coupon',plan:'starter',now})
describe('Cyber Monday checkout safeguards',()=>{
 it('runs 24 hours in London time',()=>{
  expect(check(Date.parse('2026-11-29T23:59:59Z'))).toBeNull()
  expect(check(Date.parse('2026-11-30T00:00:00Z'))).toEqual({id:'cyber-monday-2026',couponId:'cyber_monday_coupon'})
  expect(check(Date.parse('2026-12-01T00:00:00Z'))).toBeNull()
  expect(CYBER_MON_2026.endsAt-CYBER_MON_2026.startsAt).toBe(86400000)
 })
 it('never uses a discount when disabled, missing coupon or in sandbox',()=>{
  expect(check(CYBER_MON_2026.startsAt,false)).toBeNull()
  expect(cyberCheckoutEligibility({sandbox:true,enabled:true,couponId:'cyber_monday_coupon',plan:'starter',now:CYBER_MON_2026.startsAt})).toBeNull()
  expect(cyberCheckoutEligibility({sandbox:false,enabled:true,couponId:'',plan:'starter',now:CYBER_MON_2026.startsAt})).toBeNull()
 })
 it('excludes Free and Enterprise',()=>{
  for(const plan of ['free','enterprise'])expect(cyberCheckoutEligibility({sandbox:false,enabled:true,couponId:'cyber_monday_coupon',plan,now:CYBER_MON_2026.startsAt})).toBeNull()
 })
 it('requires a live, expiring, one-month 50% coupon',()=>{
  const c={valid:true,livemode:true,percent_off:50,duration:'repeating',duration_in_months:1,redeem_by:CYBER_MON_2026.endsAt/1000}
  expect(isValidCyberCoupon(c)).toBe(true)
  expect(isValidCyberCoupon({...c,duration:'once'})).toBe(false)
  expect(isValidCyberCoupon({...c,redeem_by:undefined})).toBe(false)
  expect(isValidCyberCoupon({...c,livemode:false})).toBe(false)
 })
})
