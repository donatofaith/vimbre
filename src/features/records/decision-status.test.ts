import {describe,it,expect} from 'vitest'
import {decisionStatusLabel,matchesDecisionStatus,decisionStatusChoices} from './decision-status'
describe('Decision workflow states',()=>{
 it('displays old live decisions as Agreed without changing their stored meaning',()=>{
  const row={status:'live',revisit_on:null}
  expect(decisionStatusLabel(row)).toBe('Agreed')
  expect(matchesDecisionStatus(row,'agreed')).toBe(true)
 })
 it('shows a due agreed decision as needing revisit without replacing it',()=>{
  const row={status:'live',revisit_on:'2026-12-10'}
  expect(decisionStatusLabel(row,'2026-12-12')).toBe('Revisit')
  expect(matchesDecisionStatus(row,'revisit','2026-12-12')).toBe(true)
  expect(matchesDecisionStatus(row,'agreed','2026-12-12')).toBe(false)
 })
 it('keeps historical Replaced decisions distinct from Revisit',()=>{
  const row={status:'replaced',revisit_on:'2026-12-10'}
  expect(decisionStatusLabel(row,'2026-12-12')).toBe('Replaced')
  expect(matchesDecisionStatus(row,'revisit','2026-12-12')).toBe(false)
 })
 it('supports all four new workflow values',()=>{
  expect(decisionStatusChoices.map(x=>x.label)).toEqual(['Proposed','Agreed','Reversed','Revisit'])
  expect(decisionStatusLabel({status:'proposed',revisit_on:null})).toBe('Proposed')
 })
})
