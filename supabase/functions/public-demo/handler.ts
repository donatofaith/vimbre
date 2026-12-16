import { parseCaptureOutput } from '../_shared/capture-text.ts'

export type Claim = { ok: true } | { ok: false; code: 'used' | 'busy' | 'throttled' | 'capacity' }\n\nfunction londonReferenceDate(now = new Date()) {\n  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)\n  const part = (type: string) => parts.find(item => item.type === type)?.value ?? ''\n  return `${part('year')}-${part('month')}-${part('day')}`\n}
export type DemoDependencies = {
  allowedOrigin: (origin: string) => Promise<boolean>
  identity: (request: Request) => Promise<string | null>
  claim: (hash: string, requestId: string) => Promise<Claim>
  finish: (hash: string, requestId: string, success: boolean) => Promise<void>
  generate: (text: string, signal: AbortSignal) => Promise<string>
}

async function boundedText(request: Request) {
  const reader = request.body?.getReader()
  if (!reader) throw Error('Empty request')
  let bytes = 0
  const chunks: Uint8Array[] = []
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > 20000) throw Error('Request too large')
      chunks.push(value)
    }
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock() }
  const data = new Uint8Array(bytes)
  let offset = 0
  for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.length }
  return new TextDecoder('utf-8', { fatal: true }).decode(data)
}

export function createPublicDemoHandler(deps: DemoDependencies) {
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get('origin') ?? ''
    const allowed = origin.startsWith('https://') && await deps.allowedOrigin(origin).catch(() => false)
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'Vary': 'Origin',
      ...(allowed ? { 'Access-Control-Allow-Origin': origin } : {}),
      'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    }
    const reply = (status: number, code: string, extra: Record<string, unknown> = {}) =>
      Response.json({ ok: false, code, ...extra }, { status, headers })
    if (!allowed) return reply(403, 'origin')
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (request.method !== 'POST') return reply(405, 'method')

    let text: string
    try {
      const body = JSON.parse(await boundedText(request))
      if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || typeof body.text !== 'string') return reply(400, 'invalid')
      if (body.text.length > 3000) return reply(400, 'too_long')
      text = body.text.trim()
    } catch { return reply(400, 'invalid') }
    if (!text) return reply(400, 'empty')
    if (text.length > 3000) return reply(400, 'too_long')
    const hash = await deps.identity(request)
    if (!hash) return reply(503, 'unavailable')
    const requestId = crypto.randomUUID()
    let claimed = false
    try {
      const claim = await deps.claim(hash, requestId)
      if (!claim.ok) return reply(429, claim.code)
      claimed = true
      const answer = await deps.generate(text, AbortSignal.timeout(30000))
      const proposals = parseCaptureOutput(answer, text, londonReferenceDate()).slice(0, 12)
      const tasks = proposals.filter(item => item.kind === 'action').map(item => ({
        title: item.payload.title, details: item.payload.details || '', owner: item.payload.source_owner || '',
        due_date: item.payload.due_date || '', notes: item.payload.source_excerpt || '',
      }))
      const decisions = proposals.filter(item => item.kind === 'decision').map(item => ({
        decision: item.payload.title, reason: item.payload.reason || '', owner: item.payload.decided_by || '',
        date: item.payload.decided_on || '', notes: item.payload.next_step || '',
      }))
      await deps.finish(hash, requestId, true)
      claimed = false
      return Response.json({ ok: true, tasks, decisions }, { status: 200, headers })
    } catch {
      if (claimed) await deps.finish(hash, requestId, false).catch(() => {})
      return reply(503, 'unavailable')
    }
  }
}
