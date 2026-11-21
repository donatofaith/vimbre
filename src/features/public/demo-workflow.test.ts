import { describe, expect, it } from 'vitest'
import { EXAMPLE_TEXT, exampleResults, generateDemoHandover, readDemoResults } from './demo-workflow'

describe('landing demo results', () => {
  it('keeps the existing sample available for repeated local extractions', () => {
    expect(EXAMPLE_TEXT).toContain('supplier has already confirmed it')
    expect(exampleResults().tasks).toHaveLength(2)
    expect(exampleResults().decisions[0].reason).toContain('supplier')
  })
  it('uses corrections and removals in the handover without another AI call', () => {
    const results = exampleResults()
    results.tasks[0].title = 'Send the final quote'
    results.tasks[0].owner = 'Amara'
    results.tasks[0].due_date = ''
    results.decisions[0].reason = 'Approved by the customer'
    results.tasks.pop()
    const handover = generateDemoHandover(results)
    expect(handover).toContain('Send the final quote — Amara; Deadline not specified')
    expect(handover).toContain('Reason: Approved by the customer')
    expect(handover).not.toContain('Update the client notes')
  })
  it('rejects malformed results and invalid dates', () => {
    expect(() => readDemoResults({ tasks: null, decisions: [] })).toThrow()
    expect(readDemoResults({ tasks: [{ title: 'Follow up', due_date: '2026-02-30' }], decisions: [] }).tasks[0].due_date).toBe('')
  })
})
