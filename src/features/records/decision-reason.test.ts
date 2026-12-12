import {describe,it,expect} from 'vitest'
import {weakDecisionReason} from './decision-reason'

describe('Decision reason quality',()=>{
 it('flags missing and vague reasons used in Continuity score',()=>{
  expect(weakDecisionReason('')).toBe(true)
  expect(weakDecisionReason(null)).toBe(true)
  expect(weakDecisionReason('To improve Vimbre')).toBe(true)
  expect(weakDecisionReason('For improvement')).toBe(true)
 })
 it('does not flag concrete reasons documenting the choice',()=>{
  expect(weakDecisionReason('Chosen to reduce missed customer handovers after the November review.')).toBe(false)
 })
})
