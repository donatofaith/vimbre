const readableNoindexPaths = [
  '/login',
  '/signup',
  '/forgot',
  '/reset-password',
  '/join',
  '/role-guide',
  '/handover-share',
]

export function publicRobots(value) {
  const lines = String(value ?? '').split(/\r?\n/).filter(line => {
    const match = line.match(/^\s*Disallow:\s*(\S+)\s*$/i)
    if (!match) return true
    const path = match[1].replace(/\$$/, '').replace(/\/$/, '') || '/'
    return !readableNoindexPaths.includes(path)
  })
  if (!lines.some(line => /^\s*Allow:\s*\/api\/blog\s*$/i.test(line))) {
    const apiBlock = lines.findIndex(line => /^\s*Disallow:\s*\/api\/\s*$/i.test(line))
    lines.splice(apiBlock >= 0 ? apiBlock + 1 : lines.length, 0, 'Allow: /api/blog')
  }
  return lines.join('\n').trimEnd() + '\n'
}
