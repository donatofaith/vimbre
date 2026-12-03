import {submitIndexNowSitemap} from '../server/indexnow.mjs';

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
    const result=await submitIndexNowSitemap();
    return res.end(JSON.stringify({ok:true,...result}));
  } catch (error) {
    res.statusCode = error.message === 'unauthorized' ? 401 : 502;
    return res.end(JSON.stringify({ok:false,code:error.message==='unauthorized'?'sign_in':error.message==='indexnow_rejected'?'indexnow_rejected':'submission_failed',...(error.status?{status:error.status}:{})}));
  }
}
