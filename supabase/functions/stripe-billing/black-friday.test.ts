import {describe,it,expect} from 'vitest'
import {BLACK_FRI_2026,blackCheckoutEligibility,isValidBlackCoupon} from './black-friday'
import {CYBER_MON_2026,cyberCheckoutEligibility} from './cyber-monday'
const check=(now:number,plan='starter',enabled=true,sandbox=false,sandboxPreview=false)=>blackCheckoutEligibility({sandbox,sandboxPreview,enabled,couponId:'black_friday_coupon',plan,now})
describe('Black Friday checkout',()=>{
 it('uses London GMT start and exclusive end without changing Cyber Monday',()=>{
  expect(check(Date.parse('2026-11-22T23:59:59.999Z'))).toBeNull()
  expect(check(BLACK_FRI_2026.startsAt)).toEqual({id:'black-friday-2026',couponId:'black_friday_coupon'})
  expect(check(Date.parse('2026-11-27T23:59:59.999Z'))).not.toBeNull()
  expect(check(BLACK_FRI_2026.endsAt)).toBeNull()
  expect(cyberCheckoutEligibility({sandbox:false,enabled:true,couponId:'cyber_coupon',plan:'starter',now:CYBER_MON_2026.startsAt})?.id).toBe('cyber-monday-2026')
  expect(check(CYBER_MON_2026.startsAt)).toBeNull()
 })
 it('requires its own enabled flag, coupon and one of the three paid plans',()=>{
  for(const plan of ['starter','growth','business'])expect(check(BLACK_FRI_2026.startsAt,plan)).not.toBeNull()
  for(const plan of ['free','enterprise'])expect(check(BLACK_FRI_2026.startsAt,plan)).toBeNull()
  expect(check(BLACK_FRI_2026.startsAt,'starter',false)).toBeNull()
  expect(blackCheckoutEligibility({sandbox:false,enabled:true,couponId:'',plan:'starter',now:BLACK_FRI_2026.startsAt})).toBeNull()
 })
 it('requires separate sandbox opt-in and never lets it bypass live dates',()=>{
  expect(check(0,'starter',true,true,false)).toBeNull()
  expect(check(0,'starter',true,true,true)?.id).toBe('black-friday-2026')
  expect(check(0,'starter',true,false,true)).toBeNull()
 })
 it('rejects wrong-mode, wrong-discount and late coupons',()=>{
  const coupon={valid:true,livemode:false,percent_off:50,duration:'repeating',duration_in_months:1,redeem_by:BLACK_FRI_2026.endsAt/1000}
  expect(isValidBlackCoupon(coupon,false)).toBe(true)
  expect(isValidBlackCoupon(coupon,true)).toBe(false)
  expect(isValidBlackCoupon({...coupon,livemode:true})).toBe(true)
  expect(isValidBlackCoupon({...coupon,duration:'once'})).toBe(false)
  expect(isValidBlackCoupon({...coupon,redeem_by:CYBER_MON_2026.endsAt/1000})).toBe(false)
 })
})
