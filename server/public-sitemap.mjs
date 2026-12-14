import { escape } from './website-blog.mjs'
import { origin } from '../src/lib/public-structured-data.mjs'

// Update a page's date when its public content, links or structured data materially change.
export const publicLastModified = {
  '/': '2026-11-15',
  '/pricing': '2026-11-15',
  '/faq': '2026-11-15',
  '/how-it-works': '2026-11-15',
  '/integrations': '2026-11-27',
  '/use-cases/handover': '2026-11-26',
  '/use-cases/decisions': '2026-11-27',
  '/use-cases/workday-planner': '2026-11-27',
  '/for-individuals': '2026-11-27',
  '/for-founders': '2026-11-27',
  '/for-companies': '2026-11-27',
  '/blog': '2026-11-15',
  '/about': '2026-11-28',
  '/careers': '2026-11-15',
  '/privacy': '2026-11-15',
  '/terms': '2026-11-15',
  '/competition-terms': '2026-11-15',
  '/annual-leave-handover-template': '2026-11-26',
  '/handover-form-template': '2026-11-30',
  '/meeting-minutes-template': '2026-11-24',
  '/project-handover-template': '2026-11-24',
  '/work-handover-template': '2026-11-26',
}

export const publicTemplatePaths = [
  '/annual-leave-handover-template',
  '/handover-form-template',
  '/meeting-minutes-template',
  '/project-handover-template',
  '/work-handover-template',
]

export function publicSitemapPathIsIndexable(path, configuration = {}, matchesPath = (candidate, pattern) => candidate === pattern) {
  const excluded = (configuration?.sitemapExcludes ?? []).some(pattern => matchesPath(path, pattern))
  const explicitlyRequested = ['/careers', '/privacy', '/terms'].includes(path)
  return (!excluded || explicitlyRequested) &&
    !configuration?.pages?.[path]?.robots?.startsWith('noindex') &&
    !configuration?.redirects?.some(redirect => redirect.from === path)
}

const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value) ? value.slice(0, 10) : undefined

export function sitemapXml(paths, posts = []) {
  const dates = new Map(paths.map(entry => {
    const path=typeof entry==='string'?entry:entry?.path
    return [path,date(typeof entry==='string'?publicLastModified[path]:entry?.modified)??publicLastModified[path]]
  }).filter(([path])=>typeof path==='string'))
  for (const post of posts) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) continue
    const modified = date(post.modified) ?? date(post.published)
    dates.set('/blog/' + post.slug, modified)
    if (dates.has('/blog') && modified && modified > dates.get('/blog')) dates.set('/blog', modified)
  }
  const entries = [...dates].map(([path, modified]) =>
    '<url><loc>' + escape(origin + path) + '</loc>' +
    (modified ? '<lastmod>' + modified + '</lastmod>' : '') + '</url>')
  return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    entries.join('') + '</urlset>'
}
