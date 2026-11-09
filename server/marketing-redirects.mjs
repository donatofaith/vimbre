const isPublicPath = value => typeof value === 'string'
  && /^\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]*$/i.test(value)
  && !/^\/(?:app|api|auth|login|signup|forgot|reset-password|join|handover-share|role-guide)(?:\/|$)/i.test(value)

export function validateMarketingRedirects(redirects) {
  if (!Array.isArray(redirects) || redirects.length > 100) throw new Error('Enter up to 100 redirects.')
  const targets = new Map()
  for (const entry of redirects) {
    if (!isPublicPath(entry?.from) || !isPublicPath(entry?.to) || ![301, 302].includes(entry.status)) {
      throw new Error('Redirects need two public site paths and a 301 or 302 status.')
    }
    const from = entry.from.replace(/\/$/, '') || '/'
    const to = entry.to.replace(/\/$/, '') || '/'
    if (targets.has(from)) throw new Error('Each redirect needs a unique source path.')
    targets.set(from, to)
  }
  for (const start of targets.keys()) {
    const visited = new Set()
    for (let path = start; targets.has(path); path = targets.get(path)) {
      if (visited.has(path)) throw new Error('These redirects form a loop.')
      visited.add(path)
    }
  }
}
