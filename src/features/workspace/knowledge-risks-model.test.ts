import {describe,it,expect} from 'vitest'
import {deriveKnowledgeRisks} from './knowledge-risks-model'

describe('Knowledge risks',()=>{
 it('shows a real gap with a link to the affected Record and no invented counts',()=>{
  const risks=deriveKnowledgeRisks(
   [{id:'task-1',title:'Supplier review',owner_id:null,due_date:null,status:'todo'}],
   [{id:'decision-1',title:'Keep vendor',reason:'',revisit_on:null,status:'live'}],
   [{id:'handover-1',title:'Leave cover',starts_on:'2026-12-01',cover_id:null,status:'draft'}],
   '2026-12-10',
  )
  expect(risks).toHaveLength(3)
  expect(risks.map(r=>r.category)).toContain('tasks')
  expect(risks.map(r=>r.category)).toContain('decisions')
  expect(risks.map(r=>r.category)).toContain('handovers')
  expect(risks[0].level).toBe('high')
  expect(risks.map(r=>r.href)).toContain('/app?task=task-1')
 })
 it('handles empty data without claiming risks',()=>{
  expect(deriveKnowledgeRisks([],[],[],'2026-12-10')).toEqual([])
 })
 it('only flags live decisions whose revisit date has arrived',()=>{
  const decisions=[
   {id:'a',title:'Live',reason:'Reviewed the operational risks with the team and agreed a written handover plan.',revisit_on:'2026-12-10',status:'live'},
   {id:'b',title:'Reversed',reason:'Reviewed the operational risks with the team and agreed a written handover plan.',revisit_on:'2026-12-01',status:'reversed'},
   {id:'c',title:'Future',reason:'Reviewed the operational risks with the team and agreed a written handover plan.',revisit_on:'2026-12-11',status:'live'},
  ]
  const risks=deriveKnowledgeRisks([],decisions,[],'2026-12-10')
  expect(risks.map(r=>r.detail)).toEqual(['Live'])
 })
 it('flags a vague reason even when text exists',()=>{
  const risks=deriveKnowledgeRisks([],[{id:'a',title:'Vimbre update',reason:'To improve Vimbre',revisit_on:null,status:'live'}],[],'2026-12-10')
  expect(risks).toHaveLength(1)
  expect(risks[0].title).toBe('Decision reason needs detail')
 })
 it('does not show completed handovers as outstanding',()=>{
  expect(deriveKnowledgeRisks([],[],[{id:'h',title:'Done',status:'completed',starts_on:'2026-12-01',cover_id:null}],'2026-12-10')).toEqual([])
 })
})
