import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest'
import {livePlans} from './live-catalog'
const mocks=vi.hoisted(()=>({rpc:vi.fn(),retrieve:vi.fn(),verify:vi.fn(),auth:vi.fn(),listSubscriptions:vi.fn(),listCheckout:vi.fn(),createCheckout:vi.fn(),expireCheckout:vi.fn(),price:vi.fn(),coupon:vi.fn()}))
vi.mock('@supabase/supabase-js',()=>({createClient:()=>({rpc:mocks.rpc,auth:{getUser:mocks.auth}})}))
vi.mock('stripe',()=>({default:class{
 static createFetchHttpClient(){return {}}
 static createSubtleCryptoProvider(){return {}}
 subscriptions={retrieve:mocks.retrieve,list:mocks.listSubscriptions}
 checkout={sessions:{list:mocks.listCheckout,create:mocks.createCheckout,expire:mocks.expireCheckout}}
 prices={retrieve:mocks.price}
 coupons={retrieve:mocks.coupon}
 webhooks={constructEventAsync:mocks.verify}
}}))
let handler:(req:Request)=>Promise<Response>
let cyberEnabled=false
let blackEnabled=false
beforeEach(async()=>{
 vi.resetModules();vi.clearAllMocks();cyberEnabled=false;blackEnabled=false
 vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-02T12:00:00Z'))
 vi.stubGlobal('Deno',{env:{get:(name:string)=>name==='STRIPE_LIVE_SECRET_KEY'?'rk_live_fixture':name==='CYBER_MONDAY_ENABLED'?(cyberEnabled?'true':'false'):name==='BLACK_FRIDAY_ENABLED'?(blackEnabled?'true':'false'):name==='BLACK_FRIDAY_COUPON_ID'?'black_friday_coupon':name==='CYBER_MONDAY_COUPON_ID'?'cyber_monday_coupon':name==='STRIPE_SECRET_KEY'?'rk_test_fixture':'fixture'},serve:(callback:typeof handler)=>{handler=callback}})
 mocks.rpc.mockResolvedValue({data:{ok:true},error:null})
 const p=livePlans.starter
 mocks.retrieve.mockResolvedValue({id:'sub_fixture',customer:'cus_fixture',livemode:true,status:'active',metadata:{application:'vimbre',company_id:'11111111-1111-4111-8111-111111111111'},items:{data:[{quantity:1,price:{id:p.price,currency:'gbp',unit_amount:p.amount,billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}}}]},discounts:[],cancel_at_period_end:false})
 mocks.verify.mockResolvedValue({id:'evt_fixture',type:'customer.subscription.updated',created:1793577600,livemode:true,data:{object:{id:'sub_fixture'}}})
 await import('./index')
})
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers()})
const request=(path='live-webhook')=>new Request('https://fixture.invalid/stripe-billing/'+path,{method:'POST',body:'signed fixture',headers:{'stripe-signature':'fixture'}})
describe('billing webhook bridge',()=>{
 it('syncs customer billing before the staff copy',async()=>{expect((await handler(request())).status).toBe(200);expect(mocks.rpc.mock.calls.map(call=>call[0])).toEqual(['billing_live_backend','console_billing_sync'])})
 it('does not project an invalid signature',async()=>{mocks.verify.mockRejectedValue(Error('bad signature'));expect((await handler(request())).status).toBe(400);expect(mocks.rpc).not.toHaveBeenCalled()})
 it('does not mix sandbox events into live billing',async()=>{mocks.verify.mockResolvedValue({livemode:false});expect((await handler(request())).status).toBe(400);expect(mocks.rpc).not.toHaveBeenCalled()})
 it('asks Stripe to retry a failed staff projection',async()=>{mocks.rpc.mockImplementation(async(name:string)=>({data:{ok:true},error:name==='console_billing_sync'?Error('unavailable'):null}));expect((await handler(request())).status).toBe(503);expect(mocks.rpc.mock.calls[0][0]).toBe('billing_live_backend')})
 it('keeps the sandbox webhook separate',async()=>{mocks.verify.mockResolvedValue({id:'evt_fixture',type:'customer.subscription.updated',created:1793577600,livemode:false,data:{object:{id:'sub_fixture'}}});mocks.retrieve.mockResolvedValue({id:'sub_fixture',customer:'cus_fixture',livemode:false,status:'active',items:{data:[{quantity:1,price:{id:'unknown'}}]}});expect((await handler(request('webhook'))).status).toBe(503);expect(mocks.rpc.mock.calls.some(call=>call[0]==='console_billing_sync')).toBe(false)})
})

describe('scoped Cyber Monday preview origin',()=>{
 const preview='https://vimbre-g8wcx0byd-donato-faiths-projects.vercel.app'
 it('accepts the exact preview host for authenticated billing status',async()=>{
  checkoutFixture()
  mocks.rpc.mockResolvedValue({data:{...workspace,customer_id:null},error:null})
  const response=await handler(new Request('https://fixture.invalid/stripe-billing',{
   method:'POST',headers:{origin:preview,authorization:'Bearer fixture'},
   body:JSON.stringify({operation:'status'}),
  }))
  expect(response.status).toBe(200)
  expect(response.headers.get('access-control-allow-origin')).toBe(preview)
 })
 it('rejects a different Vercel deployment host',async()=>{
  const response=await handler(new Request('https://fixture.invalid/stripe-billing',{
   method:'POST',headers:{origin:'https://unreviewed-vimbre.vercel.app'},
   body:JSON.stringify({operation:'status'}),
  }))
  expect(response.status).toBe(403)
  expect(mocks.auth).not.toHaveBeenCalled()
 })
})

describe('scoped Black Friday sandbox acceptance origin',()=>{
 const preview='https://vimbre-git-preview-black-friday-c-e0957b-donato-faiths-projects.vercel.app'
 it('permits the exact authenticated branch preview without activating a live offer',async()=>{
  checkoutFixture()
  mocks.rpc.mockResolvedValue({data:{...workspace,customer_id:null},error:null})
  const response=await handler(new Request('https://fixture.invalid/stripe-billing',{
   method:'POST',headers:{origin:preview,authorization:'Bearer fixture'},
   body:JSON.stringify({operation:'status'}),
  }))
  expect(response.status).toBe(200)
  expect(response.headers.get('access-control-allow-origin')).toBe(preview)
  expect((await response.json()).black_friday.available_now).toBe(false)
 })
})

const workspace = {company_id:'company_fixture',customer_id:'cus_fixture',members:3,checkout_token:'11111111-1111-4111-8111-111111111111',trial_consumed:false}
function checkoutFixture(trialConsumed = false) {
 mocks.auth.mockResolvedValue({data:{user:{id:'owner',email_confirmed_at:'2026-11-16'}},error:null})
 mocks.rpc.mockResolvedValue({data:{...workspace,trial_consumed:trialConsumed},error:null})
 mocks.listSubscriptions.mockResolvedValue({data:[],has_more:false})
 mocks.listCheckout.mockResolvedValue({data:[],has_more:false})
 mocks.createCheckout.mockResolvedValue({url:'https://checkout.stripe.com/fixture'})
 mocks.coupon.mockResolvedValue({valid:true,livemode:true,percent_off:50,duration:'repeating',duration_in_months:1,redeem_by:Date.parse('2026-12-01T00:00:00Z')/1000})
 mocks.price.mockImplementation(async(id:string)=>{
  const plan=Object.values(livePlans).find(candidate=>candidate.price===id)!
  return {livemode:true,unit_amount:plan.amount,currency:'gbp',recurring:{interval:'month'}}
 })
}
function checkout(plan: string,interval: 'month'|'year'='month') {
 return handler(new Request('https://fixture.invalid/stripe-billing',{
  method:'POST',headers:{authorization:'Bearer fixture'},
  body:JSON.stringify({operation:'checkout',plan,interval}),
 }))
}
describe('verified Cyber Monday webhook attribution',()=>{
 it('attributes a campaign only when the Stripe subscription carries a discount',async()=>{
  const item=livePlans.starter
  mocks.retrieve.mockResolvedValue({
   id:'sub_fixture',customer:'cus_fixture',livemode:true,status:'trialing',
   metadata:{application:'vimbre',company_id:'11111111-1111-4111-8111-111111111111',campaign:'cyber-monday-2026'},
   items:{data:[{quantity:1,price:{id:item.price,currency:'gbp',unit_amount:item.amount,
     billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}}}]},
   discounts:['di_fixture'],cancel_at_period_end:false
  })
  expect((await handler(request())).status).toBe(200)
  const call=mocks.rpc.mock.calls.find(c=>c[0]==='billing_live_backend')?.[1]?.p_data
  expect(call.campaign).toBe('cyber-monday-2026')
 })
 it('attributes an item-level Cyber Monday discount only with signed campaign metadata',async()=>{
  const item=livePlans.starter
  const discounted={
   id:'sub_fixture',customer:'cus_fixture',livemode:true,status:'trialing',
   metadata:{application:'vimbre',company_id:'11111111-1111-4111-8111-111111111111',campaign:'cyber-monday-2026'},
   items:{data:[{quantity:1,discounts:['di_item_fixture'],price:{id:item.price,currency:'gbp',unit_amount:item.amount,
    billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}}}]},
   discounts:[],cancel_at_period_end:false
  }
  mocks.retrieve.mockResolvedValueOnce(discounted)
  expect((await handler(request())).status).toBe(200)
  expect(mocks.rpc.mock.calls.find(c=>c[0]==='billing_live_backend')?.[1]?.p_data?.campaign).toBe('cyber-monday-2026')
 })
 it('does not attach a campaign to an unrelated discounted subscription',async()=>{
  const item=livePlans.starter
  mocks.retrieve.mockResolvedValueOnce({
   id:'sub_fixture',customer:'cus_fixture',livemode:true,status:'trialing',
   metadata:{application:'vimbre',company_id:'11111111-1111-4111-8111-111111111111'},
   items:{data:[{quantity:1,price:{id:item.price,currency:'gbp',unit_amount:item.amount,
    billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}}}]},
   discounts:['di_unrelated'],cancel_at_period_end:false
  })
  expect((await handler(request())).status).toBe(200)
  expect(mocks.rpc.mock.calls.find(c=>c[0]==='billing_live_backend')?.[1]?.p_data?.campaign).toBeNull()
 })
 it('does not attribute a discount when the Stripe subscription has none',async()=>{
  const item=livePlans.starter
  mocks.retrieve.mockResolvedValue({
   id:'sub_fixture',customer:'cus_fixture',livemode:true,status:'trialing',
   metadata:{application:'vimbre',company_id:'11111111-1111-4111-8111-111111111111',campaign:'cyber-monday-2026'},
   items:{data:[{quantity:1,price:{id:item.price,currency:'gbp',unit_amount:item.amount,
     billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}}}]},
   discounts:[],cancel_at_period_end:false
  })
  expect((await handler(request())).status).toBe(200)
  const call=mocks.rpc.mock.calls.find(c=>c[0]==='billing_live_backend')?.[1]?.p_data
  expect(call.campaign).toBeNull()
 })
})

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
 it.each(['starter','growth','business'] as const)('creates a secured yearly %s checkout with the annual Stripe price',async plan=>{
  checkoutFixture()
  const annual=livePlans[plan].yearly
  mocks.price.mockResolvedValue({livemode:true,unit_amount:annual.amount,currency:'gbp',recurring:{interval:'year',interval_count:1}})
  expect((await checkout(plan,'year')).status).toBe(200)
  expect(mocks.createCheckout).toHaveBeenCalledWith(expect.objectContaining({
   line_items:[{price:annual.price,quantity:1}],
   metadata:expect.objectContaining({plan,billing_interval:'year',offer:'fourteen-day-no-card-v1-year'}),
   subscription_data:expect.objectContaining({metadata:expect.objectContaining({billing_interval:'year'})}),
  }),expect.objectContaining({idempotencyKey:expect.stringContaining('-year')}))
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

describe('December offer checkout',()=>{
 it.each(['starter','growth','business'])('applies the tested coupon to %s monthly after a 14-day trial',async plan=>{
  vi.setSystemTime(new Date('2026-12-07T12:00:00Z'));checkoutFixture()
  expect((await checkout(plan)).status).toBe(200)
  expect(mocks.createCheckout.mock.calls[0][0]).toMatchObject({discounts:[{coupon:'vimbre_late_december_2026_live'}],payment_method_collection:'if_required',subscription_data:{trial_period_days:14,metadata:{campaign:'late-december-2026'}}})
 })
 it('keeps yearly billing at its listed price',async()=>{
  vi.setSystemTime(new Date('2026-12-07T12:00:00Z'));checkoutFixture()
  mocks.price.mockResolvedValue({livemode:true,unit_amount:34800,currency:'gbp',recurring:{interval:'year',interval_count:1}})
  expect((await checkout('starter','year')).status).toBe(200)
  expect(mocks.createCheckout.mock.calls[0][0]).toHaveProperty('allow_promotion_codes',true)
  expect(mocks.createCheckout.mock.calls[0][0]).not.toHaveProperty('discounts')
 })
 it('stops offering the coupon at midnight on 1 January',async()=>{
  vi.setSystemTime(new Date('2027-01-01T00:00:00Z'));checkoutFixture()
  expect((await checkout('starter')).status).toBe(200)
  expect(mocks.createCheckout.mock.calls[0][0]).not.toHaveProperty('discounts')
 })
})

describe('Black Friday independent checkout',()=>{
 it.each(['starter','growth','business'])('offers %s with the 14-day no-card trial',async plan=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-23T00:00:00Z'));blackEnabled=true
  checkoutFixture()
  mocks.coupon.mockResolvedValue({valid:true,livemode:true,percent_off:50,duration:'repeating',duration_in_months:1,redeem_by:Date.parse('2026-11-28T00:00:00Z')/1000})
  expect((await checkout(plan)).status).toBe(200)
  expect(mocks.coupon).not.toHaveBeenCalled()
  const params=mocks.createCheckout.mock.calls[0][0]
  expect(params).toMatchObject({discounts:[{coupon:'black_friday_coupon'}],payment_method_collection:'if_required',
   subscription_data:{trial_period_days:14,trial_settings:{end_behavior:{missing_payment_method:'cancel'}}}})
  expect(params.subscription_data.metadata.campaign).toBe('black-friday-2026')
 })
 it('does not apply a preview flag or a Cyber Monday coupon during Black Friday',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-27T23:59:59Z'))
  checkoutFixture()
  expect((await checkout('starter')).status).toBe(200)
  expect(mocks.createCheckout.mock.calls[0][0]).toMatchObject({allow_promotion_codes:true})
  expect(mocks.coupon).not.toHaveBeenCalled()
 })
 it('expires at midnight Saturday even with the flag enabled',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-28T00:00:00Z'));blackEnabled=true
  checkoutFixture()
  expect((await checkout('starter')).status).toBe(200)
  expect(mocks.createCheckout.mock.calls[0][0]).toMatchObject({allow_promotion_codes:true})
 })
 it('fails safely when Stripe rejects an unavailable campaign coupon',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-24T12:00:00Z'));blackEnabled=true
  checkoutFixture()
  mocks.createCheckout.mockRejectedValueOnce(new Error('Coupon unavailable'))
  expect((await checkout('starter')).status).toBe(503)
  expect(mocks.createCheckout).toHaveBeenCalledWith(expect.objectContaining({discounts:[{coupon:'black_friday_coupon'}]}),expect.anything())
 })
 it('requires a card after the one-time trial has been used',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-25T12:00:00Z'));blackEnabled=true
  checkoutFixture(true)
  mocks.coupon.mockResolvedValue({valid:true,livemode:true,percent_off:50,duration:'repeating',duration_in_months:1,redeem_by:Date.parse('2026-11-28T00:00:00Z')/1000})
  expect((await checkout('starter')).status).toBe(200)
  expect(mocks.createCheckout.mock.calls[0][0].payment_method_collection).toBe('always')
 })
 it('records campaign only from a signed, discounted Stripe subscription',async()=>{
  const item=livePlans.starter
  mocks.retrieve.mockResolvedValue({id:'sub_fixture',customer:'cus_fixture',livemode:true,status:'trialing',
   metadata:{application:'vimbre',company_id:'11111111-1111-4111-8111-111111111111',campaign:'black-friday-2026'},discounts:['di_fixture'],cancel_at_period_end:false,
   items:{data:[{quantity:1,price:{id:item.price,currency:'gbp',unit_amount:item.amount,billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}}}]}})
  expect((await handler(request())).status).toBe(200)
  expect(mocks.rpc.mock.calls.find(c=>c[0]==='billing_live_backend')?.[1]?.p_data?.campaign).toBe('black-friday-2026')
 })
})

describe('Cyber Monday trial-safe checkout',()=>{
 it.each(['starter','growth','business'])('reserves a 50% offer for %s without changing the free trial',async(plan)=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-30T12:00:00Z'));cyberEnabled=true
  checkoutFixture()
  expect((await checkout(plan)).status).toBe(200)
  expect(mocks.coupon).not.toHaveBeenCalled()
  expect(mocks.createCheckout.mock.calls[0][0]).not.toHaveProperty('allow_promotion_codes')
  expect(mocks.createCheckout).toHaveBeenCalledWith(expect.objectContaining({
   discounts:[{coupon:'cyber_monday_coupon'}],
   payment_method_collection:'if_required',
   metadata:expect.objectContaining({offer:'cyber-monday-2026-trial',plan}),
   subscription_data:expect.objectContaining({
    trial_period_days:14,trial_settings:{end_behavior:{missing_payment_method:'cancel'}}
   })
  }),expect.objectContaining({idempotencyKey:expect.stringContaining('cyber-monday-2026-trial')}))
 })
 it('preserves original Checkout on December 1',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-01T00:00:00Z'));cyberEnabled=true
  checkoutFixture()
  expect((await checkout('starter')).status).toBe(200)
  expect(mocks.coupon).not.toHaveBeenCalled()
  expect(mocks.createCheckout).toHaveBeenCalledWith(expect.objectContaining({
   allow_promotion_codes:true,payment_method_collection:'if_required',
   metadata:expect.objectContaining({offer:'fourteen-day-no-card-v1'})
  }),expect.anything())
 })
 it('fails safely when Stripe rejects an unavailable campaign coupon',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-30T12:00:00Z'));cyberEnabled=true
  checkoutFixture()
  mocks.createCheckout.mockRejectedValueOnce(new Error('Coupon unavailable'))
  const response=await checkout('starter')
  expect(response.status).toBe(503)
  expect(mocks.createCheckout).toHaveBeenCalledWith(expect.objectContaining({discounts:[{coupon:'cyber_monday_coupon'}]}),expect.anything())
 })
 it('keeps previously consumed-trial subscriptions card-required',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-30T08:00:00Z'));cyberEnabled=true
  checkoutFixture(true)
  expect((await checkout('starter')).status).toBe(200)
  const p=mocks.createCheckout.mock.calls[0][0]
  expect(p.payment_method_collection).toBe('always')
  expect(p.subscription_data).not.toHaveProperty('trial_period_days')
  expect(p.discounts).toEqual([{coupon:'cyber_monday_coupon'}])
 })
})


describe('live invoice and subscription webhook lifecycle',()=>{
 const invoice=(status:'paid'|'open',paid:number)=>({
  id:'in_test_fixture',livemode:true,customer:'cus_fixture',
  parent:{subscription_details:{subscription:'sub_fixture'}},
  currency:'gbp',amount_due:status==='paid'?paid:2900,amount_paid:paid,
  status,attempt_count:status==='paid'?1:2,due_date:null,
  status_transitions:{paid_at:status==='paid'?1793577650:null},
  hosted_invoice_url:'https://invoice.stripe.com/i/fixture'
 })
 it('projects a successfully paid invoice using verified invoice totals',async()=>{
  const i=invoice('paid',2900)
  mocks.verify.mockResolvedValue({id:'evt_invoicepaidfixture',type:'invoice.paid',created:1793577601,livemode:true,data:{object:i}})
  const response=await handler(request())
  expect(response.status).toBe(200)
  const projection=mocks.rpc.mock.calls.find(call=>call[0]==='console_billing_sync')?.[1]?.p_payload
  expect(projection?.invoice).toMatchObject({id:'in_test_fixture',amount_due_minor:2900,amount_paid_minor:2900,status:'paid'})
  expect(projection?.subscription.status).toBe('active')
 })
 it('preserves a failed invoice amount without pretending payment was received',async()=>{
  const i=invoice('open',0)
  mocks.verify.mockResolvedValue({id:'evt_invoicefailedfixture',type:'invoice.payment_failed',created:1793577602,livemode:true,data:{object:i}})
  const response=await handler(request())
  expect(response.status).toBe(200)
  const projection=mocks.rpc.mock.calls.find(call=>call[0]==='console_billing_sync')?.[1]?.p_payload
  expect(projection?.invoice).toMatchObject({amount_due_minor:2900,amount_paid_minor:0,status:'open',attempt_count:2})
 })
 it('reports the true discounted invoice amount without counting list-price revenue',async()=>{
  mocks.retrieve.mockImplementation(async()=>({
   id:'sub_fixture',customer:'cus_fixture',livemode:true,status:'active',
   metadata:{application:'vimbre',company_id:'11111111-1111-4111-8111-111111111111'},
   items:{data:[{quantity:1,price:{id:livePlans.starter.price,currency:'gbp',unit_amount:2900,billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}}}]},
   discounts:['di_cyber_monday'],cancel_at_period_end:false,cancellation_details:{reason:null}
  }))
  const i=invoice('paid',1450)
  mocks.verify.mockResolvedValue({id:'evt_cyberinvoicefixture',type:'invoice.paid',created:1793577603,livemode:true,data:{object:i}})
  expect((await handler(request())).status).toBe(200)
  const projection=mocks.rpc.mock.calls.find(call=>call[0]==='console_billing_sync')?.[1]?.p_payload
  expect(projection?.subscription.status).toBe('unknown')
  expect(projection?.invoice).toMatchObject({amount_due_minor:1450,amount_paid_minor:1450,status:'paid'})
 })
 it('projects cancelled subscriptions as cancelled, not live MRR',async()=>{
  mocks.retrieve.mockImplementation(async()=>({
   id:'sub_fixture',customer:'cus_fixture',livemode:true,status:'canceled',
   metadata:{application:'vimbre',company_id:'11111111-1111-4111-8111-111111111111'},
   items:{data:[{quantity:1,price:{id:livePlans.starter.price,currency:'gbp',unit_amount:2900,billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}}}]},
   discounts:[],cancel_at_period_end:false,cancellation_details:{reason:'cancellation_requested'}
  }))
  mocks.verify.mockResolvedValue({id:'evt_subscriptiondeletedfixture',type:'customer.subscription.deleted',created:1793577604,livemode:true,data:{object:{id:'sub_fixture'}}})
  expect((await handler(request())).status).toBe(200)
  const projection=mocks.rpc.mock.calls.find(call=>call[0]==='console_billing_sync')?.[1]?.p_payload
  expect(projection?.subscription.status).toBe('canceled')
 })
 it('requests a retry rather than linking an invoice to another subscription',async()=>{
  const i={...invoice('paid',2900),parent:{subscription_details:{subscription:'sub_other'}}}
  mocks.verify.mockResolvedValue({id:'evt_crossinvoicefixture',type:'invoice.paid',created:1793577605,livemode:true,data:{object:i}})
  expect((await handler(request())).status).toBe(503)
  expect(mocks.rpc.mock.calls.some(call=>call[0]==='console_billing_sync')).toBe(false)
 })
})


describe('authenticated Cyber Monday readiness',()=>{
 async function readStatus(){
  // The isolated readiness test has no Stripe customer; avoid unrelated customer fetches.
  mocks.rpc.mockResolvedValue({data:{...workspace,customer_id:null},error:null})
  return handler(new Request('https://fixture.invalid/stripe-billing',{
   method:'POST',headers:{authorization:'Bearer fixture'},
   body:JSON.stringify({operation:'status'})
  }))
 }
 it('reports a future offer as unavailable even when the campaign is enabled',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-29T23:59:59Z'));cyberEnabled=true
  checkoutFixture()
  const response=await readStatus()
  expect(response.status).toBe(200)
  const data=await response.json()
  expect(data.cyber_monday).toMatchObject({
   starts_at:'2026-11-30T00:00:00.000Z',
   ends_at:'2026-12-01T00:00:00.000Z',
   configured:true,
   available_now:false
  })
  expect(JSON.stringify(data)).not.toContain('cyber_monday_coupon')
 })
 it('reports availability only during the UK campaign window',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-30T12:00:00Z'));cyberEnabled=true
  checkoutFixture()
  const response=await readStatus()
  expect(response.status).toBe(200)
  expect((await response.json()).cyber_monday).toMatchObject({configured:true,available_now:true})
 })
 it('closes exactly at midnight UK time on 1 December',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-01T00:00:00Z'));cyberEnabled=true
  checkoutFixture()
  const response=await readStatus()
  expect(response.status).toBe(200)
  expect((await response.json()).cyber_monday.available_now).toBe(false)
 })
 it('reports an unconfigured campaign as unavailable',async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-30T12:00:00Z'));cyberEnabled=false
  checkoutFixture()
  const response=await readStatus()
  expect(response.status).toBe(200)
  expect((await response.json()).cyber_monday).toMatchObject({configured:false,available_now:false})
 })
})
