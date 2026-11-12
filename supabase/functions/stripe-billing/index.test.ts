import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest'
import {livePlans} from './live-catalog'
const mocks=vi.hoisted(()=>({rpc:vi.fn(),retrieve:vi.fn(),verify:vi.fn(),getUser:vi.fn(),listSubscriptions:vi.fn(),listCheckout:vi.fn(),createCheckout:vi.fn(),expireCheckout:vi.fn(),price:vi.fn()}))
vi.mock('@supabase/supabase-js',()=>({createClient:()=>({rpc:mocks.rpc,auth:{getUser:mocks.getUser}})}))
vi.mock('stripe',()=>({default:class{
 static createFetchHttpClient(){return {}}
 static createSubtleCryptoProvider(){return {}}
 subscriptions={retrieve:mocks.retrieve,list:mocks.listSubscriptions}
 checkout={sessions:{list:mocks.listCheckout,create:mocks.createCheckout,expire:mocks.expireCheckout}}
 prices={retrieve:mocks.price}
 webhooks={constructEventAsync:mocks.verify}
}}))
let handler:(req:Request)=>Promise<Response>
beforeEach(async()=>{
 vi.resetModules();vi.clearAllMocks()
 vi.stubGlobal('Deno',{env:{get:(name:string)=>name==='STRIPE_LIVE_SECRET_KEY'?'rk_live_fixture':name==='STRIPE_SECRET_KEY'?'rk_test_fixture':'fixture'},serve:(callback:typeof handler)=>{handler=callback}})
 mocks.rpc.mockResolvedValue({data:{ok:true},error:null})
 const p=livePlans.starter
 mocks.retrieve.mockResolvedValue({id:'sub_fixture',customer:'cus_fixture',livemode:true,status:'active',metadata:{application:'vimbre',company_id:'11111111-1111-4111-8111-111111111111'},items:{data:[{quantity:1,price:{id:p.price,currency:'gbp',unit_amount:p.amount,billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}}}]},discounts:[],cancel_at_period_end:false})
 mocks.verify.mockResolvedValue({id:'evt_fixture',type:'customer.subscription.updated',created:1793577600,livemode:true,data:{object:{id:'sub_fixture'}}})
 await import('./index')
})
afterEach(()=>vi.unstubAllGlobals())
const request=(path='live-webhook')=>new Request('https://fixture.invalid/stripe-billing/'+path,{method:'POST',body:'signed fixture',headers:{'stripe-signature':'fixture'}})
describe('billing webhook bridge',()=>{
 it('syncs customer billing before the staff copy',async()=>{expect((await handler(request())).status).toBe(200);expect(mocks.rpc.mock.calls.map(call=>call[0])).toEqual(['billing_live_backend','console_billing_sync'])})
 it('does not project an invalid signature',async()=>{mocks.verify.mockRejectedValue(Error('bad signature'));expect((await handler(request())).status).toBe(400);expect(mocks.rpc).not.toHaveBeenCalled()})
 it('does not mix sandbox events into live billing',async()=>{mocks.verify.mockResolvedValue({livemode:false});expect((await handler(request())).status).toBe(400);expect(mocks.rpc).not.toHaveBeenCalled()})
 it('asks Stripe to retry a failed staff projection',async()=>{mocks.rpc.mockImplementation(async(name:string)=>({data:{ok:true},error:name==='console_billing_sync'?Error('unavailable'):null}));expect((await handler(request())).status).toBe(503);expect(mocks.rpc.mock.calls[0][0]).toBe('billing_live_backend')})
 it('keeps the sandbox webhook separate',async()=>{mocks.verify.mockResolvedValue({id:'evt_fixture',type:'customer.subscription.updated',created:1793577600,livemode:false,data:{object:{id:'sub_fixture'}}});mocks.retrieve.mockResolvedValue({id:'sub_fixture',customer:'cus_fixture',livemode:false,status:'active',items:{data:[{quantity:1,price:{id:'unknown'}}]}});expect((await handler(request('webhook'))).status).toBe(503);expect(mocks.rpc.mock.calls.some(call=>call[0]==='console_billing_sync')).toBe(false)})
})

describe('paid checkout trial', () => {
 const checkout = (trialConsumed: boolean) => {
  const account = { company_id: 'fixture-company', customer_id: 'cus_fixture', members: 1, trial_consumed: trialConsumed, checkout_token: '12345678-0000-4000-8000-000000000000' }
  mocks.rpc.mockResolvedValue({ data: account, error: null })
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'fixture-owner', email_confirmed_at: '2026-11-12T00:00:00Z' } }, error: null })
  mocks.listSubscriptions.mockResolvedValue({ data: [], has_more: false })
  mocks.listCheckout.mockResolvedValue({ data: [], has_more: false })
  mocks.price.mockResolvedValue({ livemode: true, unit_amount: 2900, currency: 'gbp', recurring: { interval: 'month' } })
  mocks.createCheckout.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/fixture' })
  return handler(new Request('https://fixture.invalid/stripe-billing', {
   method: 'POST',
   headers: { authorization: 'Bearer fixture', origin: 'https://vimbre.com' },
   body: JSON.stringify({ operation: 'checkout', plan: 'starter' }),
  }))
 }

 it('requires a card and starts a 7 day trial for an eligible workspace', async () => {
  expect((await checkout(false)).status).toBe(200)
  expect(mocks.createCheckout).toHaveBeenCalledWith(expect.objectContaining({
   payment_method_collection: 'always',
   payment_method_types: ['card'],
   subscription_data: expect.objectContaining({ trial_period_days: 7 }),
  }), expect.objectContaining({ idempotencyKey: expect.any(String) }))
 })

 it('does not start a second trial for the same workspace', async () => {
  expect((await checkout(true)).status).toBe(200)
  expect(mocks.createCheckout.mock.calls[0]?.[0].subscription_data).not.toHaveProperty('trial_period_days')
 })
 it('versions the checkout so old trial links cannot be reused',async()=>{
  expect((await checkout(false)).status).toBe(200)
  const params=mocks.createCheckout.mock.calls[0]?.[0]
  expect(params.metadata).toEqual(expect.objectContaining({offer_version:'seven-day-v1',trial_days:'7',plan:'starter'}))
  expect(mocks.createCheckout.mock.calls[0]?.[1].idempotencyKey).toContain('seven-day-v1')
 })
 it('expires an unfinished older offer before creating the 7-day checkout',async()=>{
  mocks.listCheckout.mockResolvedValueOnce({data:[{id:'cs_old',mode:'subscription',url:'https://checkout.stripe.com/c/pay/old',metadata:{application:'vimbre',company_id:'fixture-company'}}],has_more:false})
  expect((await checkout(false)).status).toBe(200)
  expect(mocks.expireCheckout).toHaveBeenCalledWith('cs_old')
  expect(mocks.createCheckout).toHaveBeenCalled()
 })
 it('does not repeat the seven-day trial after an earlier trial',async()=>{
  expect((await checkout(true)).status).toBe(200)
  const params=mocks.createCheckout.mock.calls[0]?.[0]
  expect(params.subscription_data).not.toHaveProperty('trial_period_days')
  expect(params.payment_method_collection).toBe('always')
  expect(params.metadata.trial_days).toBe('0')
 })
 it('never starts paid Stripe Checkout for the Free plan',async()=>{
  expect((await checkout(false)).status).toBe(200)
  const denied=await handler(new Request('https://fixture.invalid/stripe-billing',{
   method:'POST',headers:{authorization:'Bearer fixture',origin:'https://vimbre.com'},
   body:JSON.stringify({operation:'checkout',plan:'free'}),
  }))
  expect(denied.status).toBe(400)
 })
 it('does not start a second subscription while an active trial exists',async()=>{
  await checkout(false)
  mocks.createCheckout.mockClear()
  mocks.listSubscriptions.mockResolvedValueOnce({data:[{id:'sub_already',status:'trialing'}],has_more:false})
  const blocked=await handler(new Request('https://fixture.invalid/stripe-billing',{
   method:'POST',headers:{authorization:'Bearer fixture',origin:'https://vimbre.com'},
   body:JSON.stringify({operation:'checkout',plan:'growth'}),
  }))
  expect(blocked.status).toBe(409)
  expect(mocks.createCheckout).not.toHaveBeenCalled()
 })
})
