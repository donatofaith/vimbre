import { createClient } from '@supabase/supabase-js'
import { anthropicAdapter } from '../ai-run/adapters/anthropic.ts'
import { tasks } from '../ai-run/tasks.ts'
import { createPublicDemoHandler, type Claim } from './handler.ts'

const url = Deno.env.get('SUPABASE_URL') ?? ''
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const aiKey = Deno.env.get('ANTHROPIC_API_KEY') ?? ''
const client = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

async function identity(request: Request) {
  // Supabase's gateway sets cf-connecting-ip. Never trust a caller-provided visitor cookie or query value.
  const ip = request.headers.get('cf-connecting-ip')
  if (!ip || ip.length > 64 || !/^[0-9a-f:.]+$/i.test(ip) || !serviceKey) return null
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(serviceKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('public-demo:' + ip))
  return [...new Uint8Array(signature)].map(byte => byte.toString(16).padStart(2, '0')).join('')
}

Deno.serve(createPublicDemoHandler({
  async allowedOrigin(origin) {
    const { data, error } = await client.from('public_demo_allowed_origins').select('origin').eq('origin', origin).maybeSingle()
    return !error && !!data
  },
  identity,
  async claim(hash, requestId): Promise<Claim> {
    const { data, error } = await client.rpc('public_demo_claim', { p_hash: hash, p_request: requestId })
    if (error || !data || typeof data.ok !== 'boolean') throw Error('Demo allowance unavailable')
    return data as Claim
  },
  async finish(hash, requestId, success) {
    const { data, error } = await client.rpc('public_demo_finish', { p_hash: hash, p_request: requestId, p_success: success })
    if (error || data !== true) throw Error('Demo allowance unavailable')
  },
  async generate(text, signal) {
    if (!aiKey) throw Error('AI unavailable')
    const { data: route, error } = await client.from('ai_task_routes').select('primary_model_id,enabled').eq('task', 'capture_extract').single()
    if (error || !route?.enabled) throw Error('AI route unavailable')
    const { data: model, error: modelError } = await client.from('ai_models').select('id,provider,model_name,input_price_per_million,output_price_per_million,enabled').eq('id', route.primary_model_id).single()
    if (modelError || !model?.enabled || model.provider !== 'anthropic') throw Error('AI model unavailable')
    const result = await anthropicAdapter(aiKey).generate({
      model, system: tasks.capture_extract, text, maxOutputTokens: 2200, temperature: null, signal, onDispatch() {},
    })
    if (result.stopReason !== 'end_turn' || !result.text.trim()) throw Error('Incomplete extraction')
    return result.text
  },
}))
