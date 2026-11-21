import { describe, expect, it, vi } from 'vitest'
import { createPublicDemoHandler, type DemoDependencies } from './handler'

const origin = 'https://vimbre.com'
const source = 'Maya will send the quote by Friday. We agreed to keep the price because the supplier confirmed it.'
const output = JSON.stringify({
  tasks: [{ title: 'Send the quote', details: '', owner: 'Maya', due_date: null, source_excerpt: 'Maya will send the quote by Friday.' }],
  decisions: [{ decision: 'Keep the price', why: 'The supplier confirmed it.', owner: null, date: null, next_step: null, source_excerpt: 'We agreed to keep the price because the supplier confirmed it.' }],
  summaries: [],
})
const request = (text: string, site = origin) => new Request('https://example.supabase.co/functions/v1/public-demo', { method: 'POST', headers: { origin: site }, body: JSON.stringify({ text }) })
function fixture() {
  let used = false
  let inFlight = false
  const deps: DemoDependencies = {
    allowedOrigin: vi.fn(async value => value === origin),
    identity: vi.fn(async () => 'a'.repeat(64)),
    claim: vi.fn(async () => used ? { ok: false, code: 'used' as const } : inFlight ? { ok: false, code: 'busy' as const } : (inFlight = true, { ok: true as const })),
    finish: vi.fn(async (_hash, _request, success) => { inFlight = false; if (success) used = true }),
    generate: vi.fn(async () => output),
  }
  return { deps, handle: createPublicDemoHandler(deps) }
}

describe('public demo endpoint', () => {
  it('extracts source facts once and enforces the server allowance', async () => {
    const { deps, handle } = fixture()
    const response = await handle(request(source))
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.tasks[0].owner).toBe('Maya')
    expect(body.decisions[0].reason).toBe('The supplier confirmed it.')
    expect((await handle(request('A different conversation'))).status).toBe(429)
    expect(deps.generate).toHaveBeenCalledTimes(1)
    expect(deps.finish).toHaveBeenCalledWith('a'.repeat(64), expect.any(String), true)
  })
  it('rejects empty and oversized text before claiming or calling AI', async () => {
    const { deps, handle } = fixture()
    expect((await handle(request('  '))).status).toBe(400)
    expect((await handle(request('x'.repeat(3001)))).status).toBe(400)
    expect(deps.claim).not.toHaveBeenCalled()
    expect(deps.generate).not.toHaveBeenCalled()
  })
  it('releases an allowance when the provider fails', async () => {
    const { deps, handle } = fixture()
    vi.mocked(deps.generate).mockRejectedValueOnce(Error('provider unavailable'))
    expect((await handle(request(source))).status).toBe(503)
    expect(deps.finish).toHaveBeenCalledWith('a'.repeat(64), expect.any(String), false)
    expect((await handle(request(source))).status).toBe(200)
  })
  it('rejects unrelated origins and invalid output without consuming an allowance', async () => {
    const { deps, handle } = fixture()
    expect((await handle(request(source, 'https://unrelated.example'))).status).toBe(403)
    expect(deps.identity).not.toHaveBeenCalled()
    vi.mocked(deps.generate).mockResolvedValueOnce('<script>alert(1)</script>')
    expect((await handle(request(source))).status).toBe(503)
    expect((await handle(request(source))).status).toBe(200)
  })
})
