export type RecordExportTab = 'tasks' | 'decisions' | 'context' | 'notes' | 'summary'
type Cell = string | number | null | undefined
export type RecordExportInput = {
  recordName: string
  tab: RecordExportTab
  exportedOn: string
  headings: readonly string[]
  rows: ReadonlyArray<readonly Cell[]>
}

export const escapeRecordText = (value: Cell) => String(value ?? '—').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char] ?? char))

/** Standalone print document: never includes the workspace navigation or other tabs. */
export function buildRecordExportHtml({recordName, tab, exportedOn, headings, rows}: RecordExportInput): string {
  const escape = escapeRecordText
  const tabTitle = tab.charAt(0).toUpperCase() + tab.slice(1)
  const intro = '<header><h1>' + escape(recordName) + '</h1><p>' + tabTitle + ' · Exported ' + escape(exportedOn) + '</p></header>'
  const content = rows.length === 0
    ? '<p class="empty">No ' + tab + ' match the current filters.</p>'
    : tab === 'tasks' || tab === 'summary'
      ? '<table><thead><tr>' + headings.map(label => '<th scope="col">' + escape(label) + '</th>').join('') + '</tr></thead><tbody>'
        + rows.map(row => '<tr>' + row.map(cell => '<td>' + escape(cell) + '</td>').join('') + '</tr>').join('') + '</tbody></table>'
      : '<section>' + rows.map(row => '<article><h2>' + escape(row[0]) + '</h2><dl>'
        + headings.slice(1).map((heading, i) => '<div><dt>' + escape(heading) + '</dt><dd>' + escape(row[i + 1]) + '</dd></div>').join('')
        + '</dl></article>').join('') + '</section>'
  const style = [
    '@page{size:auto;margin:16mm}',
    '*{box-sizing:border-box}',
    'body{font:12px/1.5 Arial,Helvetica,sans-serif;color:#102d49;margin:0}',
    'header{border-bottom:2px solid #155a91;padding-bottom:14px;margin-bottom:20px}',
    'h1{font-size:23px;line-height:1.25;margin:0 0 6px;overflow-wrap:anywhere}',
    'header p{margin:0;color:#526d84;font-size:11px}',
    'table{width:100%;border-collapse:collapse;table-layout:auto;font-size:10px}',
    'thead{display:table-header-group}',
    'th,td{text-align:left;vertical-align:top;border-bottom:1px solid #dce8f2;padding:8px 7px;overflow-wrap:anywhere}',
    'th{background:#eef5fc;color:#254968}',
    'tr,article{break-inside:avoid;page-break-inside:avoid}',
    'article{border:1px solid #dce8f2;border-radius:7px;padding:13px;margin-bottom:12px}',
    'h2{font-size:14px;line-height:1.4;margin:0 0 10px;overflow-wrap:anywhere}',
    'dl{margin:0}dl div{display:grid;grid-template-columns:110px 1fr;gap:10px;padding:5px 0;border-top:1px solid #edf1f5}',
    'dt{color:#526d84;font-weight:700}dd{margin:0;overflow-wrap:anywhere;white-space:pre-wrap}',
    '.empty{color:#526d84}'
  ].join('')
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + escape(recordName) + ' · ' + tabTitle
    + '</title><style>' + style + '</style></head><body><main>' + intro + content + '</main></body></html>'
}
