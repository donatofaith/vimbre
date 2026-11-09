import { createClient } from '@supabase/supabase-js'
import { postMcp, parseMcpEndpoint } from '../server/mcp/transport.mjs'

const protocol = '2025-11-25'
const supported = new Set([protocol, '2025-06-18', '2025-03-26'])
const users = (process.env.VIMBRE_MCP_PREVIEW_USERS || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean)
const production = process.env.VERCEL_ENV === 'production'
const enabled = production || (process.env.VERCEL_ENV === 'preview' && users.length > 0)
const fail = (status, error) => ({ status, error })

function rpcResult(response, id) {
  if (response.status !== 200) throw new Error('Missing MCP response')
  const messages = response.type?.startsWith('text/event-stream')
    ? response.body.split(/\r?\n\r?\n/).map(event => event.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n')).filter(Boolean).map(value => JSON.parse(value))
    : [JSON.parse(response.body)]
  const message = messages.find(item => item?.id === id && item.jsonrpc === '2.0')
  if (!message?.result || message.error) throw new Error('MCP resource request failed')
  return message.result
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'GET') return res.status(200).json({ enabled })
  if (req.method !== 'POST') return res.status(405).end()
  if (!enabled) return res.status(404).json(fail(404, 'Custom MCP is unavailable.'))
  const auth = req.headers.authorization
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return res.status(503).json(fail(503, 'Connector sign-in is unavailable.'))
  if (typeof auth !== 'string' || !auth.startsWith('Bearer ')) return res.status(401).json(fail(401, 'Sign in to continue.'))
  try {
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: auth } } })
    const { data, error } = await client.auth.getUser(auth.slice(7))
    if (error || !data.user?.email_confirmed_at || (!production && !users.includes(data.user.email?.toLowerCase()))) {
      return res.status(403).json(fail(403, 'This account cannot use custom MCP.'))
    }
    if (production || req.body?.action === 'connector-status') {
      const upstream = await fetch(new URL('/functions/v1/capture-connect', url), {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
        headers: { Authorization: auth, apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'status' }),
      })
      const result = await upstream.json()
      if (upstream.status === 429 || result.code === 'rate_limited') {
        return res.status(429).json(fail(429, 'Too many connector requests. Try again in a minute.'))
      }
      if (!upstream.ok || !result.ok) {
        if (upstream.status >= 500) return res.status(502).json(fail(502, 'Could not verify workspace access. Try again.'))
        return res.status(403).json(fail(403, 'An active Vimbre workspace is required.'))
      }
      if (req.body?.action === 'connector-status') {
        return res.status(200).json({ providers: result.providers, allowed: result.allowed })
      }
    }
    const { endpoint, token, uri } = req.body ?? {}
    if (typeof endpoint !== 'string' || endpoint.length > 1024 ||
        typeof token !== 'string' || token.length > 4096 || /[^!-~]/.test(token) ||
        (uri !== undefined && (typeof uri !== 'string' || !uri || uri.length > 2048))) {
      return res.status(400).json(fail(400, 'Check the endpoint and access token.'))
    }
    let canonical
    try { canonical = parseMcpEndpoint(endpoint).href } catch {
      return res.status(400).json(fail(400, 'Enter a public HTTPS MCP endpoint.'))
    }
    async function slot(action) {
      const { data: quota, error: quotaError } = await client.rpc('capture_mcp_slot', {
        p_endpoint: canonical, p_action: action,
      })
      if (quotaError || !quota) throw new Error('Could not check connection slots')
      return quota
    }
    if (req.body?.action === 'disconnect') return res.status(200).json(await slot('disconnect'))
    const quota = await slot('check')
    if (!quota.allowed) return res.status(409).json(fail(409, `All ${quota.limit} connection slots are in use. Disconnect a tool or upgrade your plan.`))
    const headers = { authorization: token ? 'Bearer ' + token : undefined }
    const send = (method, params, id) => postMcp(endpoint, { jsonrpc: '2.0', method, params, ...(id === undefined ? {} : { id }) }, headers)
    const initial = await send('initialize', { protocolVersion: protocol, capabilities: {}, clientInfo: { name: 'Vimbre Capture', version: '0.1.0' } }, 1)
    const info = rpcResult(initial, 1)
    if (!supported.has(info.protocolVersion) || !info.capabilities?.resources) {
      return res.status(422).json(fail(422, 'This server needs to support MCP resources over Streamable HTTP.'))
    }
    headers.session = initial.session
    headers.version = info.protocolVersion
    await send('notifications/initialized')
    const resources = rpcResult(await send('resources/list', {}, 2), 2)
    const rows = Array.isArray(resources.resources) ? resources.resources.slice(0, 50)
      .filter(item => typeof item?.uri === 'string' && item.uri.length <= 2048 && typeof item.name === 'string')
      .map(item => ({ uri: item.uri, name: item.name.slice(0, 160) })) : []
    const connected = await slot('connect')
    if (!connected.allowed) return res.status(409).json(fail(409, `All ${connected.limit} connection slots are in use.`))
    if (!uri) return res.status(200).json({ resources: rows, quota: connected })
    if (!rows.some(row => row.uri === uri)) return res.status(404).json(fail(404, 'This resource is no longer available.'))
    const result = rpcResult(await send('resources/read', { uri }, 3), 3)
    const text = Array.isArray(result.contents) ? result.contents.filter(item => item?.uri === uri && typeof item.text === 'string').map(item => item.text).join('\n\n').trim() : ''
    if (!text || text.length > 16000) return res.status(422).json(fail(422, 'Choose a text resource with up to 16,000 characters.'))
    return res.status(200).json({ text })
  } catch (error) {
    const message = error instanceof Error && /HTTP (401|403)$/.test(error.message)
      ? 'The MCP server refused access. Check its access token and permissions.'
      : 'Could not read this MCP server. Check the endpoint and try again.'
    return res.status(502).json(fail(502, message))
  }
}

