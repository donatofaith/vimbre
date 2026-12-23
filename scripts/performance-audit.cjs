(async () => {
const { chromium } = require('playwright')
const { spawn } = require('node:child_process')
const { mkdir, writeFile } = require('node:fs/promises')
const path = require('node:path')

const rawUrl = process.env.BASE_URL
if (!rawUrl) throw new Error('BASE_URL is required. Pass a Vercel preview URL or https://vimbre.com.')
const base = new URL(rawUrl)
if (base.protocol !== 'https:' || !(base.hostname === 'vimbre.com' || base.hostname.endsWith('.vercel.app'))) {
  throw new Error('BASE_URL must be an HTTPS Vimbre production or Vercel preview URL.')
}
const origin = base.origin
const outputDir = process.env.PERFORMANCE_OUTPUT_DIR || 'performance-results'

async function run(command, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', env: { ...process.env, ...env } })
    child.once('error', reject)
    child.once('close', code => code === 0 ? resolve() : reject(new Error(command + ' exited with code ' + code)))
  })
}

await mkdir(outputDir, { recursive: true })
const browser = await chromium.launch({ headless: true })
const pageResults = []
try {
  for (const route of ['/', '/pricing', '/login']) {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const started = Date.now()
    const response = await page.goto(new URL(route, origin).href, { waitUntil: 'networkidle', timeout: 45000 })
      .catch(async error => {
        pageResults.push({ route, error: error.message, elapsedMs: Date.now() - started })
        await page.close()
        return null
      })
    if (response) {
      const details = await page.evaluate(() => ({
        title: document.title,
        h1: document.querySelector('h1')?.innerText ?? null,
        documentBytes: new TextEncoder().encode(document.documentElement.outerHTML).length,
        imageCount: document.images.length,
        imagesWithoutDimensions: [...document.images].filter(image => !image.width || !image.height).length,
        fontStatus: document.fonts.status,
        resourceCount: performance.getEntriesByType('resource').length,
        transferBytes: performance.getEntriesByType('resource').reduce((sum, item) => sum + (item.transferSize || 0), 0),
      }))
      pageResults.push({ route, status: response.status(), elapsedMs: Date.now() - started, ...details, pageErrors: errors })
    }
    await page.close()
  }
} finally {
  await browser.close()
}

await writeFile(path.join(outputDir, 'route-smoke.json'), JSON.stringify({ origin, checkedAt: new Date().toISOString(), routes: pageResults }, null, 2))
const chromePath = chromium.executablePath()
const lighthouseRuns = []
for (const mode of ['mobile', 'desktop']) {
  const reportPath = path.join(outputDir, 'lighthouse-' + mode + '.json')
  const args = [
    '--yes', 'lighthouse@13.0.1', origin + '/',
    '--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage',
    '--output=json', '--output-path=' + reportPath, '--quiet',
  ]
  if (mode === 'desktop') args.push('--preset=desktop')
  await run('npx', args, { CHROME_PATH: chromePath })
  const report = JSON.parse(await (await import('node:fs/promises')).readFile(reportPath, 'utf8'))
  const auditValue = id => report.audits?.[id]?.numericValue ?? null
  lighthouseRuns.push({
    mode,
    url: report.finalDisplayedUrl || origin + '/',
    scores: Object.fromEntries(Object.entries(report.categories || {}).map(([key, value]) => [key, value.score == null ? null : Math.round(value.score * 100)])),
    metrics: {
      lcpMs: auditValue('largest-contentful-paint'),
      fcpMs: auditValue('first-contentful-paint'),
      cls: auditValue('cumulative-layout-shift'),
      tbtMs: auditValue('total-blocking-time'),
      speedIndexMs: auditValue('speed-index'),
      interactiveMs: auditValue('interactive'),
    },
    opportunities: Object.values(report.audits || {})
      .filter(audit => audit.details?.type === 'opportunity' && audit.score !== null && audit.score < 1)
      .sort((a, b) => (b.details?.overallSavingsMs || 0) - (a.details?.overallSavingsMs || 0))
      .slice(0, 10)
      .map(audit => ({ id: audit.id, title: audit.title, savingsMs: audit.details?.overallSavingsMs ?? 0, displayValue: audit.displayValue ?? null })),
    diagnostics: Object.values(report.audits || {})
      .filter(audit => ['diagnostic', 'table'].includes(audit.details?.type) && audit.score !== null && audit.score < 1)
      .slice(0, 12)
      .map(audit => ({ id: audit.id, title: audit.title, displayValue: audit.displayValue ?? null })),
  })
}
const summary = {
  origin,
  generatedAt: new Date().toISOString(),
  routeSmoke: pageResults,
  lighthouse: lighthouseRuns,
  thresholds: { lcpMs: 2500, fcpMs: 1800, cls: 0.1, tbtMs: 200, performanceScore: 90 },
  note: 'This is a diagnostic run. Performance thresholds are reported, not used to conceal or suppress measurements.',
}
await writeFile(path.join(outputDir, 'summary.json'), JSON.stringify(summary, null, 2))
console.log('PERFORMANCE_AUDIT_RESULT ' + JSON.stringify(summary))

})().catch(error => { console.error(error); process.exitCode = 1 })
