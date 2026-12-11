import {describe,it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const script=readFileSync(fileURLToPath(new URL('../supabase/migrations/20261211204500_enable_record_filing_ai_route.sql',import.meta.url)),'utf8')
describe('AI record suggestion route migration',()=>{
 it('enables only the review-only task using an existing approved workstream model',()=>{
  expect(script).toContain("select 'records_file',primary_model_id")
  expect(script).toContain("where task='role_workstream' and enabled=true")
  expect(script).toContain('on conflict(task) do nothing')
 })
})
