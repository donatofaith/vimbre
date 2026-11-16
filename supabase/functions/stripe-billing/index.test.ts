import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest'
import {livePlans} from './live-catalog'
const mocks=vi.hoisted(()=>({rpc:vi.fn(),retrieve:vi.fn(),verify:vi.fn(),auth:vi.fn(),listSubscriptions:vi.fn(),listCheckout:vi.fn(),createCheckout:vi.fn(),expireCheckout:vi.fn(),price:vi.fn()}))
vi.mock('@supabase/supabase-js',()=>({createClient:()=>({rpc:mocks.rpc,auth:{getUser:mocks.auth}})}))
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

const workspace = {company_id:'company_fixture',customer_id:'cus_fixture',members:3,checkout_token:'11111111-1111-4111-8111-111111111111',trial_consumed:false}
function checkoutFixture(trialConsumed = false) {
 mocks.auth.mockResolvedValue({data:{user:{id:'owner',email_confirmed_at:'2026-11-16'}},error:null})
 mocks.rpc.mockResolvedValue({data:{...workspace,trial_consumed:trialConsumed},error:null})
 mocks.listSubscriptions.mockResolvedValue({data:[],has_more:false})
 mocks.listCheckout.mockResolvedValue({data:[],has_more:false})
 mocks.createCheckout.mockResolvedValue({url:'https://checkout.stripe.com/fixture'})
 mocks.price.mockImplementation(async(id:string)=>{
  const plan=Object.values(livePlans).find(candidate=>candidate.price===id)!
  return {livemode:true,unit_amount:plan.amount,currency:'gbp',recurring:{interval:'month'}}
 })
}
function checkout(plan: string) {
 return handler(new Request('https://fixture.invalid/stripe-billing',{
  method:'POST',headers:{authorization:'Bearer fixture'},
  body:JSON.stringify({operation:'checkout',plan}),
 }))
}
describe('14-day paid-plan trial policy',()=>{
 it.each(['starter','growth','business'])('starts %s without a card and cancels if none is added',async(plan)=>{
  checkoutFixture()
  expect((await checkout(plan)).status).toBe(200)
  expect(mocks.createCheckout).toHaveBeenCalledWith(expect.objectContaining({
   payment_method_collection:'if_required',
   metadata:expect.objectContaining({plan,offer:'fourteen-day-no-card-v1'}),
   subscription_data:expect.objectContaining({
    trial_period_days:14,trial_settings:{end_behavior:{missing_payment_method:'cancel'}},
   }),
  }),expect.objectContaining({idempotencyKey:expect.stringContaining('fourteen-day-no-card-v1')}))
 })
 it('reports the no-card policy before the billing page starts checkout',async()=>{
  checkoutFixture()
  mocks.rpc.mockResolvedValue({data:{...workspace,customer_id:null},error:null})
  const response=await handler(new Request('https://fixture.invalid/stripe-billing',{
   method:'POST',headers:{authorization:'Bearer fixture'},body:JSON.stringify({operation:'status'}),
  }))
  expect(await response.json()).toEqual(expect.objectContaining({ready:true,trial_days:14,trial_requires_card:false}))
  expect(mocks.createCheckout).not.toHaveBeenCalled()
 })
 it('requires payment for a workspace that has used its trial',async()=>{
  checkoutFixture(true)
  expect((await checkout('starter')).status).toBe(200)
  const params=mocks.createCheckout.mock.calls[0][0]
  expect(params.payment_method_collection).toBe('always')
  expect(params.subscription_data).not.toHaveProperty('trial_period_days')
 })
 it('replaces a stale card-required checkout and reuses a matching no-card session',async()=>{
  checkoutFixture()
  const stale={id:'cs_old',mode:'subscription',metadata:{application:'vimbre',company_id:workspace.company_id}}
  mocks.listCheckout.mockResolvedValueOnce({data:[stale],has_more:false})
  expect((await checkout('starter')).status).toBe(200)
  expect(mocks.expireCheckout).toHaveBeenCalledWith('cs_old')
  const matching={...stale,id:'cs_current',url:'https://checkout.stripe.com/current',metadata:{...stale.metadata,offer:'fourteen-day-no-card-v1',plan:'starter'}}
  mocks.listCheckout.mockResolvedValueOnce({data:[matching],has_more:false})
  const response=await checkout('starter')
  expect(await response.json()).toEqual({url:matching.url})
  expect(mocks.createCheckout).toHaveBeenCalledTimes(1)
 })
})
