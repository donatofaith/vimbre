export type DemoTask = { id: string; title: string; details: string; owner: string; due_date: string; notes: string }
export type DemoDecision = { id: string; decision: string; reason: string; owner: string; date: string; notes: string }
export type DemoResults = { tasks: DemoTask[]; decisions: DemoDecision[] }

export const EXAMPLE_TEXT = [
  'Maya: Tom, please send the supplier quote by Friday.',
  'Tom: I’ll send it. Priya will cover the invoice follow up while I’m away.',
].join('\\n')

export function exampleResults(): DemoResults {
  return {
    tasks: [
      { id: crypto.randomUUID(), title: 'Send the supplier quote', details: '', owner: 'Tom', due_date: '2026-12-18', notes: '' },
      { id: crypto.randomUUID(), title: 'Follow up on the invoice', details: 'Cover while Tom is away.', owner: 'Priya', due_date: '', notes: '' },
    ],
    decisions: [{ id: crypto.randomUUID(), decision: 'Priya will cover the invoice follow up', reason: 'Tom will be away.', owner: 'Tom', date: '', notes: 'Handover to Priya.' }],
  }
}

const short = (value: unknown, max = 500): string => typeof value === 'string' ? value.trim().slice(0, max) : ''
const date = (value: unknown): string => {
  const text = short(value, 10)
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(text)) return ''
  const parsed = new Date(text + 'T00:00:00Z')
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === text ? text : ''
}
export function readDemoResults(value: unknown): DemoResults {
  if (!value || typeof value !== 'object') throw new Error('Invalid extraction')
  const data = value as { tasks?: unknown; decisions?: unknown }
  if (!Array.isArray(data.tasks) || !Array.isArray(data.decisions) || data.tasks.length + data.decisions.length > 12) throw new Error('Invalid extraction')
  return {
    tasks: data.tasks.map((item: unknown) => { if (!item || typeof item !== 'object') throw new Error('Invalid task'); const row = item as Record<string, unknown>; const title = short(row.title, 200); if (!title) throw new Error('Invalid task'); return { id: crypto.randomUUID(), title, details: short(row.details), owner: short(row.owner, 120), due_date: date(row.due_date), notes: short(row.notes) } }),
    decisions: data.decisions.map((item: unknown) => { if (!item || typeof item !== 'object') throw new Error('Invalid decision'); const row = item as Record<string, unknown>; const decision = short(row.decision, 200); if (!decision) throw new Error('Invalid decision'); return { id: crypto.randomUUID(), decision, reason: short(row.reason), owner: short(row.owner, 120), date: date(row.date), notes: short(row.notes) } }),
  }
}
export function generateDemoHandover(results: DemoResults): string {
  const lines = ['Handover', '', 'Outstanding tasks']
  if (!results.tasks.length) lines.push('None recorded.')
  for (const task of results.tasks) { lines.push('- ' + task.title + ' — ' + (task.owner || 'Owner not specified') + '; ' + (task.due_date || 'Deadline not specified')); if (task.details) lines.push('  ' + task.details); if (task.notes) lines.push('  Note: ' + task.notes) }
  lines.push('', 'Decisions and reasons')
  if (!results.decisions.length) lines.push('None recorded.')
  for (const decision of results.decisions) { lines.push('- ' + decision.decision); lines.push('  Reason: ' + (decision.reason || 'Reason not specified')); if (decision.owner) lines.push('  Decided by: ' + decision.owner); if (decision.date) lines.push('  Date: ' + decision.date); if (decision.notes) lines.push('  Note: ' + decision.notes) }
  return lines.join('\\n')
}
