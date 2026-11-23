import {describe,it,expect} from 'vitest'
import {BLACK_FRIDAY,blackDiscountable,blackFridayActive,blackFridayPreview,selectCampaign} from './black-friday-campaign'
describe('Black Friday display',()=>{
 it('uses the exclusive Saturday midnight boundary in London GMT',()=>{
  expect(BLACK_FRIDAY.timezone).toBe('Europe/London')
  expect(blackFridayActive(Date.parse('2026-11-22T23:59:59.999Z'))).toBe(false)
  expect(blackFridayActive(Date.parse('2026-11-23T00:00:00.000Z'))).toBe(true)
  expect(blackFridayActive(Date.parse('2026-11-27T23:59:59.999Z'))).toBe(true)
  expect(blackFridayActive(Date.parse('2026-11-28T00:00:00.000Z'))).toBe(false)
 })
 it('limits the offer to the independently listed paid plans',()=>{
  expect(['starter','growth','business'].every(blackDiscountable)).toBe(true)
  expect(blackDiscountable('free')).toBe(false)
  expect(blackDiscountable('enterprise')).toBe(false)
 })
 it('keeps both previews display-only and gives a live campaign priority',()=>{
  expect(blackFridayPreview('?black_friday_preview=1','vimbre.com')).toBe(false)
  expect(blackFridayPreview('?black_friday_preview=1','preview.vercel.app')).toBe(true)
  expect(selectCampaign({blackLive:false,blackPreview:true,cyberLive:false,cyberPreview:true})).toBe('black')
  expect(selectCampaign({blackLive:false,blackPreview:true,cyberLive:true,cyberPreview:false})).toBe('cyber')
  expect(selectCampaign({blackLive:true,blackPreview:false,cyberLive:false,cyberPreview:true})).toBe('black')
  expect(selectCampaign({blackLive:false,blackPreview:false,cyberLive:false,cyberPreview:false})).toBeNull()
 })
});
