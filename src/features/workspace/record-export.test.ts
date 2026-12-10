import {describe, expect, it} from 'vitest'
import {buildRecordExportHtml} from './record-export'

describe('focused Record export', () => {
  it('prints only the chosen decisions, including their reasons and who decided', () => {
    const output = buildRecordExportHtml({
      recordName: 'Client Alpha', tab: 'decisions', exportedOn: '10 Dec 2026',
      headings: ['Decision', 'Reason', 'Who decided', 'Date', 'Status', 'Source'],
      rows: [['Keep supplier', 'Reliable deliveries', 'Ada', '2026-12-10', 'Live', 'Capture']],
    })
    expect(output).toContain('Reliable deliveries')
    expect(output).toContain('Who decided')
    expect(output).toContain('Ada')
    expect(output).toContain('Client Alpha')
    expect(output).not.toContain('Workspace Library')
    expect(output).not.toContain('New Record')
    expect(output).not.toContain('window.print()')
  })

  it('escapes user content instead of treating it as markup', () => {
    const output = buildRecordExportHtml({
      recordName: '<script>alert(1)</script>', tab: 'context', exportedOn: 'Today',
      headings: ['Context', 'Added by', 'Added on', 'Source', 'Visibility'],
      rows: [['<img src=x onerror=alert(1)> & notes', 'Pat', '2026-12-10', 'Manual', 'Private']],
    })
    expect(output).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(output).toContain('&lt;img src=x onerror=alert(1)&gt; &amp; notes')
    expect(output).toContain('Private')
    expect(output).not.toContain('<script>')
    expect(output).not.toContain('<img')
  })

  it('shows an honest empty state for the current tab', () => {
    const output = buildRecordExportHtml({
      recordName: 'Unfiled', tab: 'tasks', exportedOn: 'Today',
      headings: ['Task'], rows: [],
    })
    expect(output).toContain('No tasks match the current filters.')
    expect(output).not.toContain('<table>')
  })
})

it('prints the Notes tab only, escaping all imported text',()=>{
 const output=buildRecordExportHtml({
  recordName:'Client A',tab:'notes',exportedOn:'10 Dec 2026',
  headings:['Note','Added by','Added on','Visibility'],
  rows:[['Meeting notes <script>','Ada','2026-12-10','Private']]
 })
 expect(output).toContain('Meeting notes &lt;script&gt;')
 expect(output).toContain('Private')
 expect(output).not.toContain('<script>')
 expect(output).not.toContain('Workspace Library')
})
it('shows a factual client summary as a readable table',()=>{
 const output=buildRecordExportHtml({
  recordName:'Client A',tab:'summary',exportedOn:'10 Dec 2026',
  headings:['Field','Value'],rows:[['Open tasks','3']]
 })
 expect(output).toContain('<table>')
 expect(output).toContain('Open tasks')
 expect(output).toContain('3')
})
