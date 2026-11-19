import {describe,it,expect} from 'vitest'
import {CYBER_MONDAY,campaignActive,previewCampaign,discountedPrice,discountable} from './cyber-campaign'
describe('one-day Cyber Monday',()=>{
 it('runs exactly 24 hours GMT',()=>{
  expect(campaignActive(Date.parse('2026-11-29T23:59:59Z'))).toBe(false)
  expect(campaignActive(Date.parse('2026-11-30T00:00:00Z'))).toBe(true)
  expect(campaignActive(Date.parse('2026-11-30T23:59:59Z'))).toBe(true)
  expect(campaignActive(Date.parse('2026-12-01T00:00:00Z'))).toBe(false)
  expect(Date.parse(CYBER_MONDAY.endsAt)-Date.parse(CYBER_MONDAY.startsAt)).toBe(86400000)
 })
 it('discounts only Starter, Growth and Business',()=>{
  expect(discountable('Free')).toBe(false)
  expect(discountable('Enterprise')).toBe(false)
  expect(discountable('Starter')).toBe(true)
  expect(discountedPrice(29)).toBe(14.5)
  expect(discountedPrice(99)).toBe(49.5)
  expect(discountedPrice(249)).toBe(124.5)
 })
 it('allows preview rendering only on Vercel hosts',()=>{
  expect(previewCampaign('?cyber_preview=1','vimbre.com')).toBe(false)
  expect(previewCampaign('?cyber_preview=1','vimbre-preview.vercel.app')).toBe(true)
  expect(previewCampaign('','vimbre-preview.vercel.app')).toBe(false)
 })
})
