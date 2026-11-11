const INDEXNOW_KEY = '7ed9c9e1c714103dae6d4127f4005ed7';
const SITE = 'https://vimbre.com';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    return res.end(JSON.stringify({ ok: false, code: 'method_not_allowed' }));
  }
  if (process.env.VERCEL_ENV !== 'production') {
    res.statusCode = 409;
    return res.end(JSON.stringify({ ok: false, code: 'production_deployment_required' }));
  }
  const authorization = req.headers.authorization;
  if (!/^Bearer [\w.-]+$/.test(authorization || '')) {
    res.statusCode = 401;
    return res.end(JSON.stringify({ ok: false, code: 'sign_in' }));
  }
  const base = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !publishableKey) {
    res.statusCode = 503;
    return res.end(JSON.stringify({ ok: false, code: 'service_unavailable' }));
  }
  try {
    const guardResponse = await fetch(new URL('/rest/v1/rpc/console_marketing_draft', base), {
      method: 'POST',
      headers: { apikey: publishableKey, Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_action: 'get' }),
      signal: AbortSignal.timeout(10000),
    });
    if (!guardResponse.ok) throw new Error('unauthorized');
    const guard = await guardResponse.json();
    if (!guard?.ok) {
      res.statusCode = 403;
      return res.end(JSON.stringify({ ok: false, code: 'not_allowed' }));
    }
    const sitemapResponse = await fetch(SITE + '/sitemap.xml', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!sitemapResponse.ok) throw new Error('sitemap_unavailable');
    const sitemap = await sitemapResponse.text();
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((match) => match[1].trim())
      .filter((value) => {
        try { const url = new URL(value); return url.origin === SITE && !url.pathname.startsWith('/app/'); }
        catch { return false; }
      });
    const urlList = [...new Set(urls)];
    if (!urlList.length || urlList.length > 10000) throw new Error('invalid_sitemap');
    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: 'vimbre.com', key: INDEXNOW_KEY, keyLocation: SITE + '/' + INDEXNOW_KEY + '.txt', urlList }),
      signal: AbortSignal.timeout(15000),
    });
    if (response.status !== 200 && response.status !== 202) {
      res.statusCode = 502;
      return res.end(JSON.stringify({ ok: false, code: 'indexnow_rejected', status: response.status }));
    }
    return res.end(JSON.stringify({ ok: true, submitted: urlList.length, status: response.status }));
  } catch (error) {
    res.statusCode = error.message === 'unauthorized' ? 401 : 502;
    return res.end(JSON.stringify({ ok: false, code: error.message === 'unauthorized' ? 'sign_in' : 'submission_failed' }));
  }
}
