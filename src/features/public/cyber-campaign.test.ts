import {describe,it,expect} from 'vitest'
import {CYBER_MONDAY,campaignActive,previewCampaign,retainCyberPreview,retainCyberPreviewAcrossTabs,discountedPrice,discountable} from './cyber-campaign'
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
 it('retains a visual preview on Vercel after redirect without enabling production',()=>{
  const saved=new Map<string,string>()
  const store={getItem:(k:string)=>saved.get(k)??null,setItem:(k:string,v:string)=>{saved.set(k,v)}}
  expect(retainCyberPreview('?cyber_preview=1','vimbre-test.vercel.app',store)).toBe(true)
  expect(retainCyberPreview('','vimbre-test.vercel.app',store)).toBe(true)
  expect(retainCyberPreview('?cyber_preview=1','vimbre.com',store)).toBe(false)
  expect(retainCyberPreview('','vimbre.com',store)).toBe(false)
 })
 it('retains display-only preview through a new tab on the same host, then expires',()=>{
  const durable=new Map<string,string>()
  const store={getItem:(k:string)=>durable.get(k)??null,setItem:(k:string,v:string)=>{durable.set(k,v)}}
  const at=Date.parse('2026-11-21T07:00:00Z')
  expect(retainCyberPreviewAcrossTabs('?cyber_preview=1','vimbre-qa.vercel.app',null,store,at)).toBe(true)
  expect(retainCyberPreviewAcrossTabs('','vimbre-qa.vercel.app',null,store,at+1000)).toBe(true)
  expect(retainCyberPreviewAcrossTabs('','vimbre.com',null,store,at+1000)).toBe(false)
  expect(retainCyberPreviewAcrossTabs('','vimbre-qa.vercel.app',null,store,at+6*3600000+1)).toBe(false)
 })
 it('allows preview rendering only on Vercel hosts',()=>{
  expect(previewCampaign('?cyber_preview=1','vimbre.com')).toBe(false)
  expect(previewCampaign('?cyber_preview=1','vimbre-preview.vercel.app')).toBe(true)
  expect(previewCampaign('','vimbre-preview.vercel.app')).toBe(false)
 })
})
