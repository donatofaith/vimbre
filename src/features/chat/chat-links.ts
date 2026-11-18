/** Keep link detection consistent with rendered chat message links. */
export type DetectedChatLink = { display: string; url: string }

const linkTokens = /(https?:\/\/[^\s<>"']+)/gi

export function splitChatLinkParts(text: string): string[] {
  return text.split(linkTokens)
}

export function chatLinkFromPart(part: string): DetectedChatLink | null {
  if (!/^https?:\/\//i.test(part)) return null
  const display = part.replace(/[.,!?;:]+$/, '').replace(/\)+$/, closing => {
    const opens = (part.match(/\(/g) ?? []).length
    const closes = (part.match(/\)/g) ?? []).length
    return closing.slice(0, Math.max(0, closing.length - Math.max(0, closes - opens)))
  })
  try {
    const parsed = new URL(display)
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) return null
    return { display, url: parsed.href }
  } catch {
    return null
  }
}

/** Returns only valid URLs actually written in this message's text. */
export function extractChatLinks(text: string): string[] {
  return splitChatLinkParts(text).flatMap(part => {
    const link = chatLinkFromPart(part)
    return link ? [link.url] : []
  })
}
