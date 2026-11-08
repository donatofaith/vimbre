import { lookup } from 'node:dns/promises'
import { request } from 'node:https'
import { isIP } from 'node:net'

const maxResponseBytes = 256 * 1024
const deadlineMs = 8000

export function isPublicIPv4(address) {
  if (isIP(address) !== 4) return false
  const [a, b, c] = address.split('.').map(Number)
  return a > 0 && a < 224 && a !== 10 && a !== 127 &&
    !(a === 100 && b >= 64 && b <= 127) &&
    !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && (b === 0 || b === 168 || b === 88 && c === 99)) &&
    !(a === 198 && (b === 18 || b === 19 || b === 51 && c === 100)) &&
    !(a === 203 && b === 0 && c === 113)
}

export function parseMcpEndpoint(value) {
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.port || url.username || url.password ||
      url.hash || url.search || !url.hostname.includes('.') ||
      isIP(url.hostname) || /(?:^|\.)(localhost|local|internal|test|invalid|example)\.?$/i.test(url.hostname)) {
    throw new Error('Use a public HTTPS MCP endpoint')
  }
  return url
}

// Pin the validated address while preserving hostname verification and TLS SNI.
export async function postMcp(endpoint, message, headers = {}) {
  const url = parseMcpEndpoint(endpoint)
  const signal = AbortSignal.timeout(deadlineMs)
  let onAbort
  try {
    const answers = await Promise.race([
      lookup(url.hostname, { all: true, family: 4 }),
      new Promise((_, reject) => {
        onAbort = () => reject(new Error('MCP request timed out'))
        signal.addEventListener('abort', onAbort, { once: true })
      }),
    ])
    if (!answers.length || answers.some(({address}) => !isPublicIPv4(address))) {
      throw new Error('MCP endpoint resolves to a restricted address')
    }
    const { address } = answers[0]
    const body = JSON.stringify(message)
    return await new Promise((resolve, reject) => {
      const req = request(url, {
        method: 'POST', agent: false, family: 4, autoSelectFamily: false, signal,
        lookup: (_host, _options, callback) => callback(null, address, 4),
        headers: {
          ...(headers.authorization ? { authorization: headers.authorization } : {}),
          ...(headers.session ? { 'mcp-session-id': headers.session } : {}),
          ...(headers.version ? { 'mcp-protocol-version': headers.version } : {}),
          accept: 'application/json, text/event-stream',
          'content-type': 'application/json',
          'content-length': Buffer.byteLength(body),
        },
      }, response => {
        response.on('error', reject)
        const status = response.statusCode ?? 0
        if (status !== 200 && status !== 202) {
          response.destroy()
          reject(new Error(`MCP endpoint returned HTTP ${status}`))
          return
        }
        const chunks = []
        let size = 0
        response.on('data', chunk => {
          size += chunk.length
          if (size > maxResponseBytes) {
            req.destroy(new Error('MCP response is too large'))
          } else {
            chunks.push(chunk)
          }
        })
        response.on('end', () => resolve({
          status,
          type: response.headers['content-type'],
          session: response.headers['mcp-session-id'],
          body: Buffer.concat(chunks).toString('utf8'),
        }))
      })
      req.on('error', reject)
      req.end(body)
    })
  } finally {
    if (onAbort) signal.removeEventListener('abort', onAbort)
  }
}
