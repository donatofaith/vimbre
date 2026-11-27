import {formatSeoTitle} from '../src/lib/seo-title.mjs'
import {effectiveSeoPage} from './editorial-seo.mjs'
const escape = value => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char])

function httpsUrl(value, origin) {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const url = new URL(value, origin)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

// Existing HTML remains the fallback when a setting has no published override.
export function renderSeoHead(html, pathname, configuration, origin = 'https://vimbre.com') {
  const defaults = configuration?.defaults ?? {}
  const page = effectiveSeoPage(pathname,configuration)
  const head = html.match(/<head(?:\s[^>]*)?>([\s\S]*?)<\/head\s*>/i)
  if (!head) return html
  let contents = head[1]

  function replace(pattern, tag) {
    contents = contents.replace(pattern, '')
    contents += '\n' + tag
  }

  function meta(attribute, name, value) {
    if (typeof value !== 'string' || !value.trim()) return
    const key = name.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&')
    replace(new RegExp('<meta\\b(?=[^>]*\\s' + attribute + '=["\']' + key + '["\'])[^>]*>', 'gi'),
      '<meta ' + attribute + '="' + name + '" content="' + escape(value) + '">')
  }

  function link(rel, value) {
    const url = httpsUrl(value, origin)
    if (!url) return
    replace(new RegExp('<link\\b(?=[^>]*\\srel=["\']' + rel + '["\'])[^>]*>', 'gi'),
      '<link rel="' + rel + '" href="' + escape(url) + '">')
  }

  const decode = value => value.replace(/&(?:amp|lt|gt|quot|#39|#x27);/g, entity => ({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&#x27;':"'"}[entity]))
  const existingTitle = decode(contents.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '')
  const title = typeof page?.title === 'string' && page.title.trim() ? page.title : existingTitle
  const formatted = formatSeoTitle(title,defaults.titleTemplate)
  if (formatted) {
    replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '<title>' + escape(formatted) + '</title>')
  }

  meta('name', 'description', page?.description || defaults.description)
  meta('property', 'og:title', page?.ogTitle ? formatSeoTitle(page.ogTitle) : formatted)
  meta('name', 'twitter:title', page?.ogTitle ? formatSeoTitle(page.ogTitle) : formatted)
  meta('property', 'og:description', page?.ogDescription || page?.description || defaults.description)
  meta('name', 'twitter:description', page?.ogDescription || page?.description || defaults.description)
  meta('property', 'og:image', httpsUrl(page?.ogImage || defaults.socialImage, origin))
  meta('name', 'twitter:image', httpsUrl(page?.ogImage || defaults.socialImage, origin))
  meta('name', 'twitter:card', ['summary', 'summary_large_image'].includes(page?.twitterCard) ? page.twitterCard : null)
  if (/^(index|noindex),\s*(follow|nofollow)$/.test(page?.robots ?? '')) meta('name', 'robots', page.robots)
  link('canonical', page?.canonical)
  link('icon', defaults.favicon)

  if (page?.structuredData && typeof page.structuredData === 'object') {
    const json = JSON.stringify(page.structuredData).replaceAll('<', '\\u003c')
    replace(/<script\b(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>[\s\S]*?<\/script>/gi,
      '<script type="application/ld+json">' + json + '</script>')
  }

  for (const tag of Array.isArray(configuration?.verification) ? configuration.verification : []) {
    if (typeof tag?.name === 'string' && /^[a-z][a-z0-9:_-]{0,79}$/i.test(tag.name)
      && !/^(description|robots|referrer|viewport|twitter:|og:)/i.test(tag.name)) {
      meta('name', tag.name, tag.content)
    }
  }

  return html.slice(0, head.index) + head[0].slice(0, head[0].indexOf('>') + 1) + contents + '</head>' + html.slice(head.index + head[0].length)
}

