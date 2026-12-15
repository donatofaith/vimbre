const { chromium } = require('playwright')
const { spawn } = require('node:child_process')
const { readFile, mkdir } = require('node:fs/promises')
const path = require('node:path')

const baseUrl = new URL(process.env.BASE_URL || 'https://vimbre.com')
if (baseUrl.protocol !== 'https:' || !(baseUrl.hostname === 'vimbre.com' || baseUrl.hostname.endsWith('.vercel.app'))) {
  throw new Error('BASE_URL must be an HTTPS Vimbre production or Vercel preview URL.')
}
const url = baseUrl.origin + '/'
const outputDir = '/tmp/vimbre-public-audit'
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

function run(args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', args, { stdio: 'inherit', env: { ...process.env, ...env } })
    child.once('error', reject)
    child.once('close', code => code === 0 ? resolve() : reject(new Error('Lighthouse exited with code ' + code)))
  })
}

;(async () => {
  await mkdir(outputDir, { recursive: true })
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw new Error('Homepage returned HTTP ' + response.status)
  const html = await response.text()
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim()
  const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i)?.[1]
  const socialImage = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i)?.[1]
  const hasPrerenderedContent = /<div[^>]+id=["']root["'][^>]*>\s*<(?:main|div|section)/i.test(html)
  if (!title || !canonical || !hasPrerenderedContent) {
    throw new Error('Homepage HTML is missing a title, canonical URL, or server-rendered root content.')
  }
  let socialImageStatus = null
  if (socialImage) {
    const imageUrl = new URL(socialImage, url)
    const imageResponse = await fetch(imageUrl, { method: 'HEAD', signal: AbortSignal.timeout(15000) })
    socialImageStatus = imageResponse.status
    if (!imageResponse.ok) throw new Error('Open Graph image returned HTTP ' + imageResponse.status + ': ' + imageUrl.href)
  }
  console.log('LIVE_HTML ' + JSON.stringify({ url, status: response.status, title, canonical, hasPrerenderedContent, socialImage, socialImageStatus }))

  const browser = await chromium.launch({ headless: true })
  try {
    for (const route of ['/pricing', '/login']) {
      const page = await browser.newPage()
      const routeResponse = await page.goto(new URL(route, url).href, { waitUntil: 'domcontentloaded', timeout: 30000 })
      const heading = await page.locator('h1').first().textContent().catch(() => null)
      console.log('ROUTE_CHECK ' + JSON.stringify({ route, status: routeResponse?.status() ?? null, heading }))
      if (!routeResponse?.ok() || !heading?.trim()) throw new Error('Public route failed smoke check: ' + route)
      await page.close()
    }
  } finally {
    await browser.close()
  }

  const chromePath = chromium.executablePath()
  for (const mode of ['mobile', 'desktop']) {
    const reportPath = path.join(outputDir, 'lighthouse-' + mode + '.json')
    const args = [
      '--yes', 'lighthouse@13.0.1', url,
      '--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage',
      '--output=json', '--output-path=' + reportPath, '--quiet',
    ]
    if (mode === 'desktop') args.push('--preset=desktop')
    await run(args, { CHROME_PATH: chromePath })
    const report = JSON.parse(await readFile(reportPath, 'utf8'))
    const scores = Object.fromEntries(Object.entries(report.categories).map(([key, value]) => [key, value.score == null ? null : Math.round(value.score * 100)]))
    const metrics = Object.fromEntries(['largest-contentful-paint', 'first-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time', 'speed-index', 'interactive'].flatMap(key => report.audits[key] ? [[key, report.audits[key].numericValue]] : []))
    const opportunities = Object.entries(report.audits)
      .filter(([, audit]) => audit.details?.type === 'opportunity' && audit.score !== null && audit.score < 1)
      .sort((a, b) => (b[1].details?.overallSavingsMs || 0) - (a[1].details?.overallSavingsMs || 0))
      .slice(0, 10)
      .map(([id, audit]) => ({ id, title: audit.title, savingsMs: audit.details?.overallSavingsMs ?? 0, displayValue: audit.displayValue ?? null }))
    console.log('LIGHTHOUSE_RESULT ' + JSON.stringify({ mode, url, scores, metrics, opportunities }))
  }
})().catch(error => { console.error(error); process.exitCode = 1 })
