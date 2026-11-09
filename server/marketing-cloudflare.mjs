const origin = 'https://vimbre.com'

// The publisher supplies the affected public URLs. Never request a zone-wide purge.
export async function purgeCloudflarePages(paths, {zoneId, token, request = fetch}) {
  if (!/^[a-f0-9]{32}$/i.test(zoneId ?? '') || !token) {
    throw new Error('Cloudflare cache purge is not configured.')
  }
  const files = [...new Set(paths.map(path => {
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
      throw new Error('Cache purge requires a public Vimbre path.')
    }
    const url = new URL(path, origin)
    if (url.origin !== origin || url.hash || /^\/(app|api|auth)(\/|$)/i.test(url.pathname)) {
      throw new Error('Cache purge requires a public Vimbre path.')
    }
    return url.href
  }))]
  for (let offset = 0; offset < files.length; offset += 30) {
    const response = await request('https://api.cloudflare.com/client/v4/zones/' + zoneId + '/purge_cache', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: files.slice(offset, offset + 30) }),
      signal: AbortSignal.timeout(10000),
    })
    if (!response.ok || (await response.json()).success !== true) {
      throw new Error('Cloudflare could not purge the affected pages.')
    }
  }
}
