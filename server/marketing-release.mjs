export async function readMarketingRelease() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return null
  try {
    const response = await fetch(new URL('/rest/v1/rpc/website_marketing_release', url), {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(1500),
    })
    if (!response.ok) return null
    const release = await response.json()
    return release && typeof release === 'object' && !Array.isArray(release) ? release : null
  } catch {
    return null
  }
}

