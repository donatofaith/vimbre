import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
const migration=readFileSync(new URL('../supabase/migrations/20261120210000_verified_cyber_monday_trial_email.sql',import.meta.url),'utf8')
describe('Verified Cyber Monday mail database contract',()=>{
 it('persists only an explicit server-verified campaign identifier',()=>{
  expect(migration).toContain("offer_campaign=case when p_data->>'campaign'='cyber-monday-2026' then 'cyber-monday-2026' else null end")
  expect(migration).toContain("CHECK (offer_campaign IS NULL OR offer_campaign = 'cyber-monday-2026')")
 })
 it('passes the campaign through a trial queue without accepting a user-provided coupon',()=>{
  expect(migration).toContain("'campaign',case when a.offer_campaign='cyber-monday-2026' then a.offer_campaign else null end")
  expect(migration).not.toMatch(/p_data->>'promo_code'|p_data->>'coupon_code'/)
 })
 it('reports the same fourteen-day trial policy as the website',()=>{
  expect(migration).toContain("'trial_days',14")
 })
})
