import {beforeEach,afterEach,describe,expect,it,vi} from 'vitest'

const mocks=vi.hoisted(()=>({rpc:vi.fn(),fetch:vi.fn(),pending:[] as Promise<unknown>[]}))
vi.mock('@supabase/supabase-js',()=>({createClient:()=>({rpc:mocks.rpc})}))
let handler:(request:Request)=>Promise<Response>
const TOKEN='a'.repeat(64)
const authorization={Authorization:'Bearer '+TOKEN,'Content-Type':'application/json'}
function request(body:unknown={}):Request{
 return new Request('https://fixture.invalid/functions/v1/billing-mail',{
  method:'POST',headers:authorization,body:JSON.stringify(body)
 })
}
const unverified={senders:[{email:'different@example.invalid',active:true}]}
const verified={senders:[{email:'billing@example.invalid',active:true}]}

beforeEach(async()=>{
 vi.resetModules()
 vi.clearAllMocks()
 mocks.pending=[]
 mocks.rpc.mockImplementation(async(name:string)=>{
  if(name==='billing_trial_authorize')return {data:true,error:null}
  if(name==='billing_trial_delivery')return {data:[],error:null}
  return {error:{message:'Unexpected RPC'}}
 })
 mocks.fetch.mockResolvedValue(Response.json(unverified))
 vi.stubGlobal('fetch',mocks.fetch)
 vi.stubGlobal('Deno',{env:{get:(name:string)=>({
  SUPABASE_URL:'https://fixture.supabase.invalid',
  SUPABASE_SERVICE_ROLE_KEY:'fixture-service',
  BREVO_TRANSACTIONAL_KEY:'fixture-brevo',
  VIMBRE_REMINDER_SENDER:'billing@example.invalid',
 } as Record<string,string>)[name]??null},serve:(callback:typeof handler)=>{handler=callback}})
 vi.stubGlobal('EdgeRuntime',{waitUntil:(promise:Promise<unknown>)=>{mocks.pending.push(promise)}})
 await import('./index.ts')
})
afterEach(()=>vi.unstubAllGlobals())

describe('billing email sender activation gate',()=>{
 it('reports an unverified sender without sending any message',async()=>{
  const response=await handler(request({probe:true}))
  expect(response.status).toBe(503)
  expect(await response.json()).toMatchObject({ready:false,sender_registered:false,sender_active:false,sender_email:'billing@example.invalid',emails_sent:0})
  expect(mocks.rpc.mock.calls.some(([name])=>name==='billing_trial_delivery')).toBe(false)
 })
 it('leaves the due queue untouched while its configured sender is not registered',async()=>{
  const response=await handler(request())
  expect(response.status).toBe(503)
  expect(mocks.pending).toHaveLength(0)
  expect(mocks.rpc.mock.calls.some(([name])=>name==='billing_trial_delivery')).toBe(false)
 })
 it('only starts queue processing after the sender is verified',async()=>{
  mocks.fetch.mockResolvedValue(Response.json(verified))
  const response=await handler(request())
  expect(response.status).toBe(202)
  expect(mocks.pending).toHaveLength(1)
  await Promise.all(mocks.pending)
  expect(mocks.rpc.mock.calls.some(([name,params])=>name==='billing_trial_delivery'&&params.p_action==='claim')).toBe(true)
 })
 it('sends the transactional idempotency key using Brevo supported casing',async()=>{
  const job={id:'55555555-5555-4555-8555-555555555555',email:'recipient@example.invalid',name:'Alex',kind:'started',plan:'Starter',amount:29,trial_ends_at:'2026-12-14T17:30:00.000Z',campaign:'cyber-monday-2026'}
  mocks.rpc.mockImplementation(async(name:string,params?:{p_action?:string})=>{
   if(name==='billing_trial_authorize')return {data:true,error:null}
   if(name==='billing_trial_delivery'&&params?.p_action==='claim')return {data:[job],error:null}
   if(name==='billing_trial_delivery'&&params?.p_action==='finish')return {data:{ok:true},error:null}
   return {error:{message:'Unexpected RPC'}}
  })
  mocks.fetch.mockImplementation(async(url:string)=>{
   if(url.includes('/v3/senders'))return Response.json(verified)
   if(url.includes('/v3/smtp/email'))return new Response(null,{status:201})
   return new Response(null,{status:404})
  })
  const response=await handler(request())
  expect(response.status).toBe(202)
  await Promise.all(mocks.pending)
  const call=mocks.fetch.mock.calls.find(([url])=>url.includes('/v3/smtp/email'))
  expect(call).toBeTruthy()
  const payload=JSON.parse(call?.[1]?.body as string)
  expect(payload.headers).toEqual({IdempotencyKey:job.id})
 })
 it('returns an error without queue claims if the provider check fails',async()=>{
  mocks.fetch.mockResolvedValue(new Response(null,{status:429}))
  const response=await handler(request())
  expect(response.status).toBe(503)
  expect(mocks.pending).toHaveLength(0)
  expect(mocks.rpc.mock.calls.some(([name])=>name==='billing_trial_delivery')).toBe(false)
 })
 it('refuses unauthenticated callers without querying Brevo',async()=>{
  const response=await handler(new Request('https://fixture.invalid/functions/v1/billing-mail',{method:'POST',body:'{}'}))
  expect(response.status).toBe(401)
  expect(mocks.fetch).not.toHaveBeenCalled()
 })
})
