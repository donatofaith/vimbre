import { describe, expect, it } from 'vitest'
import { EXAMPLE_TEXT, exampleResults, generateDemoHandover, readDemoResults } from './demo-workflow'

describe('landing demo results', () => {
  it('shows the approved Maya Tom and Priya conversation with two tasks and one decision', () => {
    expect(EXAMPLE_TEXT).toContain('Maya: Tom, please send the supplier quote by Friday.')
    expect(EXAMPLE_TEXT).toContain('Tom: I’ll send it. Priya will cover the invoice follow up while I’m away.')
    const results = exampleResults()
    expect(results.tasks).toHaveLength(2)
    expect(results.tasks[0]).toMatchObject({ title: 'Send the supplier quote', owner: 'Tom', due_date: '2026-12-18' })
    expect(results.tasks[1]).toMatchObject({ title: 'Follow up on the invoice', owner: 'Priya' })
    expect(results.decisions).toHaveLength(1)
    expect(results.decisions[0].decision).toContain('Priya')
  })
  it('uses corrections and removals in the handover without another AI call', () => {
    const results = exampleResults()
    results.tasks[0].title = 'Send the final quote'
    results.tasks[0].owner = 'Amara'
    results.tasks[0].due_date = ''
    results.decisions[0].reason = 'Tom will be away.'
    results.tasks.pop()
    const handover = generateDemoHandover(results)
    expect(handover).toContain('Send the final quote: Amara; Deadline not specified')
    expect(handover).toContain('Reason: Tom will be away.')
    expect(handover).not.toContain('—')
    expect(handover).not.toContain(' - ')
  })
  it('rejects malformed results and invalid dates', () => {
    expect(() => readDemoResults({ tasks: null, decisions: [] })).toThrow()
    expect(readDemoResults({ tasks: [{ title: 'Follow up', due_date: '2026-02-30' }], decisions: [] }).tasks[0].due_date).toBe('')
  })
})
