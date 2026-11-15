import { readFileSync } from 'node:fs'
import { publishedPosts } from '../server/website-blog.mjs'
import { sitemapXml } from '../server/public-sitemap.mjs'

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60')
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.statusCode = 405
    return res.end()
  }
  try {
    const paths = JSON.parse(readFileSync(new URL('./generated/sitemap-base.json', import.meta.url), 'utf8'))
    const posts = await publishedPosts().catch(() => [])
    return res.end(req.method === 'HEAD' ? '' : sitemapXml(paths, posts))
  } catch {
    res.statusCode = 503
    return res.end()
  }
}
