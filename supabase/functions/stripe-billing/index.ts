import Stripe from 'stripe'
import {createClient} from '@supabase/supabase-js'
import {plans as sandboxPlans,PORTAL_CONFIGURATION as sandboxPortal,STRIPE_ACCOUNT as sandboxAccount,remainingTrial,TRIAL_DAYS as LIVE_TRIAL_DAYS,type Plan} from './catalog.ts'
import {livePlans,LIVE_ACCOUNT,LIVE_PORTAL,LIVE_CHECKOUT_ENABLED} from './live-catalog.ts'
import {consoleProjection} from './console-projection.ts'
import {cyberCheckoutEligibility,isValidCyberCoupon} from './cyber-monday.ts'
import {blackCheckoutEligibility,isValidBlackCoupon,BLACK_FRI_2026} from './black-friday.ts'
import {decemberCheckoutEligibility,DECEMBER_2026} from './december-offer.ts'
const TRIAL_OFFER_VERSION = 'fourteen-day-no-card-v1'
const noCardTrial = {
 payment_method_collection: 'if_required' as const,
 subscription_data: {
  trial_period_days: LIVE_TRIAL_DAYS,
  trial_settings: {end_behavior: {missing_payment_method: 'cancel' as const}},
 },
}
const origins=new Set(['https://vimbre.com','https://www.vimbre.com','https://vimbre.co.uk','https://www.vimbre.co.uk','http://localhost:5173',
 // Exact build host used for the display-only Cyber Monday acceptance preview.
 'https://vimbre-g8wcx0byd-donato-faiths-projects.vercel.app',
 // Exact, authenticated branch preview for isolated Black Friday sandbox acceptance.
 'https://vimbre-git-preview-black-friday-c-e0957b-donato-faiths-projects.vercel.app'])
const service=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
function makeHandler(sandbox:boolean){
const plans=sandbox?sandboxPlans:livePlans
const PORTAL_CONFIGURATION=sandbox?sandboxPortal:LIVE_PORTAL
const STRIPE_ACCOUNT=sandbox?sandboxAccount:LIVE_ACCOUNT
const planForPrice=(id:string)=>(Object.keys(plans) as Plan[]).find(p=>plans[p].price===id||plans[p].yearly.price===id)
const priceFor=(plan:(typeof plans)[Plan],interval:'month'|'year')=>interval==='year'?plan.yearly:{price:plan.price,amount:plan.amount}
const backendName=sandbox?'billing_vimbre_sandbox_backend':'billing_live_backend'
const secretName=sandbox?'STRIPE_SANDBOX_WEBHOOK_SECRET':'STRIPE_LIVE_WEBHOOK_SECRET'
const returnUrl='https://vimbre.com/app/billing'+(sandbox?'?billing=sandbox':'')
const key=Deno.env.get(sandbox?'STRIPE_SANDBOX_SECRET_KEY':'STRIPE_LIVE_SECRET_KEY')??''
const stripe=key.startsWith(sandbox?'rk_test_':'rk_live_')?new Stripe(key,{apiVersion:'2026-08-26.dahlia',httpClient:Stripe.createFetchHttpClient(),maxNetworkRetries:2,timeout:15000}):null
type BillingAccount={company_id:string;company_name:string;customer_id:string|null;subscription_id:string|null;trial_ends_at:string;members:number;checkout_token:string;trial_consumed?:boolean}
async function backend(operation:string,data:Record<string,unknown>){const r=await service.rpc(backendName,{p_operation:operation,p_data:data});if(r.error)throw r.error;return r.data}
const acceptedEvents=new Set(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','customer.subscription.paused','customer.subscription.resumed','invoice.paid','invoice.payment_failed'])
async function syncSubscription(subscriptionId:string,event:{id:string;type:string;created?:number},invoice?:Stripe.Invoice){
 if(!stripe)throw Error('not_configured')
 const syncedAt=new Date().toISOString()
 const sub=await stripe.subscriptions.retrieve(subscriptionId)
 if(sub.livemode===sandbox||sub.items.data.length!==1||!planForPrice(sub.items.data[0].price.id)||sub.items.data[0].quantity!==1)throw Error('subscription_mismatch')
 const item=sub.items.data[0]
 const result=await backend('event',{stripe_account:STRIPE_ACCOUNT,livemode:!sandbox,event_id:event.id,event_type:event.type,customer_id:typeof sub.customer==='string'?sub.customer:sub.customer.id,subscription_id:sub.id,price_id:item.price.id,status:sub.status,campaign:['cyber-monday-2026','black-friday-2026','late-december-2026'].includes(sub.metadata?.campaign??'')&&((Array.isArray(sub.discounts)&&sub.discounts.length>0)||Boolean((sub as unknown as {discount?:unknown}).discount)||(Array.isArray((item as unknown as {discounts?:unknown[]}).discounts)&&((item as unknown as {discounts?:unknown[]}).discounts?.length??0)>0))?sub.metadata?.campaign:null,period_ends_at:item.current_period_end?new Date(item.current_period_end*1000).toISOString():null,cancel_at_period_end:sub.cancel_at_period_end,synced_at:syncedAt,...(!sandbox?{trial_started_at:sub.trial_start?new Date(sub.trial_start*1000).toISOString():null,trial_ends_at:sub.trial_end?new Date(sub.trial_end*1000).toISOString():null}:{})})
 if(!sandbox&&event.created!==undefined){
  const {error}=await service.rpc('console_billing_sync',{p_payload:consoleProjection(sub,{id:event.id,created:event.created},invoice)})
  if(error)throw error // A retry repairs the staff copy; customer sync is idempotent.
 }
 return result
}
async function webhook(req:Request){
 const secret=Deno.env.get(secretName)
 if(!stripe||!secret)return Response.json({error:'Webhook is not configured.'},{status:503})
 if(Number(req.headers.get('content-length')??0)>1000000)return new Response(null,{status:413})
 const raw=await req.text();if(raw.length>1000000)return new Response(null,{status:413})
 let event:Stripe.Event
 try{event=await stripe.webhooks.constructEventAsync(raw,req.headers.get('stripe-signature')??'',secret,300,Stripe.createSubtleCryptoProvider())}catch{return new Response(null,{status:400})}
 if(event.livemode===sandbox)return new Response(null,{status:400})
 if(String(event.type)==='vimbre.readiness'){
   try{
     for(const plan of Object.values(plans))for(const expected of [{price:plan.price,amount:plan.amount},plan.yearly]){const price=await stripe.prices.retrieve(expected.price);if(price.livemode===sandbox||!price.active||price.currency!=='gbp'||price.unit_amount!==expected.amount)throw Error('Price mismatch')}
     const portal=await stripe.billingPortal.configurations.retrieve(PORTAL_CONFIGURATION);if(!portal.active||portal.livemode===sandbox)throw Error('Portal mismatch')
     const draft=await stripe.checkout.sessions.create({mode:'subscription',line_items:[{price:plans.starter.price,quantity:1}],...noCardTrial,success_url:returnUrl,cancel_url:returnUrl,integration_identifier:'vimbre_readiness_'+Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>String.fromCharCode(97+n%26)).join(''),metadata:{application:'vimbre',readiness_probe:'true'}})
     await stripe.checkout.sessions.expire(draft.id)
     return Response.json({ready:true,prices:6,portal:true,draft_checkout_expired:true,charges_made:0})
   }catch{return Response.json({ready:false,error:'Stripe live configuration check failed.'},{status:503})}
 }
 if(!acceptedEvents.has(event.type))return Response.json({ignored:true})
 try{
   let id:string|undefined
   if(event.type.startsWith('customer.subscription.'))id=(event.data.object as Stripe.Subscription).id
   else if(event.type.startsWith('checkout.session.')){const session=event.data.object as Stripe.Checkout.Session;if(session.mode!=='subscription')return Response.json({ignored:true});id=typeof session.subscription==='string'?session.subscription:session.subscription?.id}
   else{const invoice=event.data.object as Stripe.Invoice;const sub=invoice.parent?.subscription_details?.subscription;id=typeof sub==='string'?sub:sub?.id}
   if(!id)return Response.json({ignored:true})
   return Response.json(await syncSubscription(id,event,event.type.startsWith('invoice.')?event.data.object as Stripe.Invoice:undefined))
 }catch{return Response.json({error:'Subscription update could not be processed.'},{status:503})}
}
return async(req:Request)=>{
 const origin=req.headers.get('origin')??''
 const headers={'Access-Control-Allow-Origin':origins.has(origin)?origin:'https://vimbre.com','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin','Cache-Control':'no-store'}
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(req.method!=='POST')return new Response(null,{status:405,headers})
 if(new URL(req.url).pathname.endsWith('/webhook')||new URL(req.url).pathname.endsWith('/live-webhook'))return webhook(req)
 if(origin&&!origins.has(origin))return new Response(null,{status:403,headers})
 if(!stripe)return Response.json({error:'Billing is not available yet.'},{status:503,headers})
 try{
   const token=req.headers.get('authorization')?.replace(/^Bearer /,'')
   if(!token)return new Response(null,{status:401,headers})
   const auth=await service.auth.getUser(token)
   if(auth.error||!auth.data.user?.email_confirmed_at)return new Response(null,{status:401,headers})
   const userId=auth.data.user.id
   let account:BillingAccount
   try{account=await backend('context',{user_id:userId})}catch{return new Response(null,{status:403,headers})}
   const input=await req.json();const operation=input.operation
   const interval: 'month'|'year'=input.interval==='year'?'year':'month'
   if(operation==='status'){
     let hasPaymentMethod=false
     if(account.customer_id){
       const customerId=account.customer_id
       const list=await stripe.subscriptions.list({customer:customerId,status:'all',limit:100})
       const current=list.data.find(s=>s.id===account.subscription_id)??list.data.find(s=>s.metadata.application==='vimbre')
       if(current){await syncSubscription(current.id,{id:'reconcile_'+crypto.randomUUID(),type:'billing.status.refreshed'});account=await backend('context',{user_id:userId});hasPaymentMethod=Boolean(current.default_payment_method||current.default_source)}
       const customer=await stripe.customers.retrieve(customerId)
       if(!customer.deleted)hasPaymentMethod=hasPaymentMethod||Boolean(customer.invoice_settings.default_payment_method||customer.default_source)
     }
     const liveCampaignEnabled=!sandbox&&Deno.env.get('CYBER_MONDAY_ENABLED')==='true'
     const configuredCoupon=Deno.env.get('CYBER_MONDAY_COUPON_ID')??''
     const liveCampaignEligible=cyberCheckoutEligibility({sandbox:false,sandboxPreview:false,enabled:liveCampaignEnabled,couponId:configuredCoupon,plan:'starter',now:Date.now()})
     const blackCampaignEnabled=!sandbox&&Deno.env.get('BLACK_FRIDAY_ENABLED')==='true'
     const blackCoupon=Deno.env.get('BLACK_FRIDAY_COUPON_ID')??''
     const blackEligible=blackCheckoutEligibility({sandbox:false,sandboxPreview:false,enabled:blackCampaignEnabled,couponId:blackCoupon,plan:'starter',now:Date.now()})
     const blackAvailable=Boolean(blackEligible&&LIVE_CHECKOUT_ENABLED)
     const decemberAvailable=Boolean(decemberCheckoutEligibility({sandbox:false,plan:'starter'}))&&LIVE_CHECKOUT_ENABLED
     const campaignStatus={december_offer:{starts_at:new Date(DECEMBER_2026.startsAt).toISOString(),ends_at:new Date(DECEMBER_2026.endsAt).toISOString(),configured:true,available_now:sandbox?Boolean(decemberCheckoutEligibility({sandbox:true,plan:'starter'})):decemberAvailable},...(!sandbox?{black_friday:{starts_at:new Date(BLACK_FRI_2026.startsAt).toISOString(),ends_at:new Date(BLACK_FRI_2026.endsAt).toISOString(),configured:blackCampaignEnabled&&/^[a-zA-Z0-9_-]{6,100}$/.test(blackCoupon),available_now:blackAvailable},cyber_monday:{starts_at:'2026-11-30T00:00:00.000Z',ends_at:'2026-12-01T00:00:00.000Z',configured:liveCampaignEnabled&&/^[a-zA-Z0-9_-]{6,100}$/.test(configuredCoupon),available_now:Boolean(liveCampaignEligible)&&LIVE_CHECKOUT_ENABLED}}:{})}
     return Response.json({...account,...(!sandbox?{trial_days:LIVE_TRIAL_DAYS,trial_requires_card:false}:{}),...campaignStatus,has_payment_method:hasPaymentMethod,checked_at:new Date().toISOString(),ready:Boolean(Deno.env.get(secretName))&&(sandbox||LIVE_CHECKOUT_ENABLED)},{headers})
   }
   if(!sandbox&&!LIVE_CHECKOUT_ENABLED)return Response.json({error:'Subscriptions are not available yet.'},{status:503,headers})
   if(!Deno.env.get(secretName))return Response.json({error:'Billing is temporarily unavailable. Please try again.'},{status:503,headers})
   if(operation!=='checkout'&&operation!=='portal')return new Response(null,{status:400,headers})
   if(!account.customer_id){const customer=await stripe.customers.create({name:account.company_name,email:auth.data.user.email,metadata:{application:'vimbre',company_id:account.company_id}},{idempotencyKey:'vimbre-'+(sandbox?'test':'live')+'-customer-'+account.company_id});account=await backend('bind_customer',{user_id:userId,customer_id:customer.id})}
   const customerId=account.customer_id
   if(!customerId)throw Error('customer_missing')
   if(operation==='portal'){
     let flow:Stripe.BillingPortal.SessionCreateParams.FlowData|undefined
     if(input.plan){
       const target=Object.hasOwn(plans,input.plan)?plans[input.plan as Plan]:null
       if(!target||account.members>target.seats||!account.subscription_id)return Response.json({error:'Choose a plan that fits your team.'},{status:409,headers})
       const subscription=await stripe.subscriptions.retrieve(account.subscription_id)
       const targetPrice=priceFor(target,interval)
       flow={type:'subscription_update_confirm',subscription_update_confirm:{subscription:subscription.id,items:[{id:subscription.items.data[0].id,price:targetPrice.price,quantity:1}]},after_completion:{type:'redirect',redirect:{return_url:returnUrl}}}
     }
     const portal=await stripe.billingPortal.sessions.create({customer:customerId,configuration:PORTAL_CONFIGURATION,return_url:returnUrl,...(flow?{flow_data:flow}:{})})
     return Response.json({url:portal.url},{headers})
   }
   const plan=typeof input.plan==='string'&&Object.hasOwn(plans,input.plan)?plans[input.plan as Plan]:null
   if(!plan)return Response.json({error:'Choose a listed plan.'},{status:400,headers})
   const selectedPrice=priceFor(plan,interval)
   if(account.members>plan.seats)return Response.json({error:'Choose a plan that fits your active team size.'},{status:409,headers})
   // Check provider state too: webhook delivery may lag behind a previous completed checkout.
   const subscriptions=await stripe.subscriptions.list({customer:customerId,status:'all',limit:100})
   if(subscriptions.has_more||subscriptions.data.some(s=>!['canceled','incomplete_expired'].includes(s.status)))return Response.json({error:'A subscription already exists. Use Manage billing.'},{status:409,headers})
   const existing=await stripe.checkout.sessions.list({customer:customerId,status:'open',limit:100})
   const startsFreeTrial=!sandbox&&!account.trial_consumed
   // Sandbox simulation can run before campaign day; live eligibility remains date-gated.
   const sandboxPreview=sandbox&&Deno.env.get('CYBER_MONDAY_SANDBOX_ENABLED')==='true'
   const cyber=interval==='month'?cyberCheckoutEligibility({sandbox,sandboxPreview,enabled:sandbox?sandboxPreview:Deno.env.get('CYBER_MONDAY_ENABLED')==='true',couponId:Deno.env.get(sandbox?'CYBER_MONDAY_SANDBOX_COUPON_ID':'CYBER_MONDAY_COUPON_ID')??'',plan:input.plan,now:Date.now()}):null
   const blackSandboxPreview=sandbox&&Deno.env.get('BLACK_FRIDAY_SANDBOX_ENABLED')==='true'
   const black=interval==='month'?blackCheckoutEligibility({sandbox,enabled:sandbox?blackSandboxPreview&&input.sandbox_campaign==='black-friday-2026':Deno.env.get('BLACK_FRIDAY_ENABLED')==='true',sandboxPreview:blackSandboxPreview,couponId:Deno.env.get(sandbox?'BLACK_FRIDAY_SANDBOX_COUPON_ID':'BLACK_FRIDAY_COUPON_ID')??'',plan:input.plan,now:Date.now()}):null
   const december=interval==='month'?decemberCheckoutEligibility({sandbox,plan:input.plan,now:Date.now()}):null
   const campaign=sandbox&&input.sandbox_campaign==='black-friday-2026'?black:december??(!sandbox?black??cyber:cyber)
   const offer=(campaign?campaign.id+(sandbox?'-sandbox':startsFreeTrial?'-trial':'-paid'):sandbox?'sandbox':startsFreeTrial?TRIAL_OFFER_VERSION:'paid-v1')+(interval==='year'?'-year':'')
   const owned=existing.data.filter(session=>session.mode==='subscription'&&session.metadata?.application==='vimbre'&&session.metadata?.company_id===account.company_id)
   if(existing.has_more||owned.length!==existing.data.length)return Response.json({error:'A checkout is already in progress.'},{status:409,headers})
   const reusable=owned.find(session=>session.metadata?.offer===offer&&session.metadata?.plan===input.plan&&(session.metadata?.billing_interval??'month')===interval&&session.url)
   if(reusable?.url)return Response.json({url:reusable.url},{headers})
   for(const session of owned)await stripe.checkout.sessions.expire(session.id)
   const providerPrice=await stripe.prices.retrieve(selectedPrice.price)
   if(providerPrice.livemode===sandbox||providerPrice.unit_amount!==selectedPrice.amount||providerPrice.currency!=='gbp'||providerPrice.recurring?.interval!==interval||(providerPrice.recurring.interval_count??1)!==1)throw Error('price_mismatch')
   // Stripe validates the coupon when creating Checkout. The restricted billing key has no coupon_read scope.

   account=await backend('checkout_claim',{user_id:userId,plan:input.plan})
   const trialEnd=sandbox?remainingTrial(account.trial_ends_at):undefined
   // Stripe requires at least 48 hours for a trial Checkout. Shorter remaining trials stay local;
   // paid checkout is explicit in the UI and never silently charges before the trial deadline.
   if(sandbox&&!trialEnd&&Date.parse(account.trial_ends_at)>Date.now())return Response.json({error:'Your free trial is still running. Add billing after it ends, or manage an existing subscription.'},{status:409,headers})
   const suffix=account.checkout_token.replaceAll('-','').slice(0,8).split('').map((c:string)=>String.fromCharCode(97+parseInt(c,16))).join('')
   if(startsFreeTrial!==(!sandbox&&!account.trial_consumed))return Response.json({error:'Trial eligibility changed. Reopen billing and try again.'},{status:409,headers})
   const session=await stripe.checkout.sessions.create({
    mode:'subscription',...(campaign?{discounts:[{coupon:campaign.couponId}]}:{allow_promotion_codes:true}),customer:customerId,
    line_items:[{price:selectedPrice.price,quantity:1}],
    payment_method_collection:startsFreeTrial?noCardTrial.payment_method_collection:'always',
    client_reference_id:account.company_id,
    metadata:{application:'vimbre',company_id:account.company_id,offer,plan:input.plan,billing_interval:interval},
    subscription_data:{
     metadata:{application:'vimbre',company_id:account.company_id,billing_interval:interval,...(campaign?{campaign:campaign.id}:{})},billing_mode:{type:'flexible'},
     ...(startsFreeTrial?noCardTrial.subscription_data:trialEnd?{trial_end:trialEnd,trial_settings:noCardTrial.subscription_data.trial_settings}:{}),
    },
    success_url:returnUrl+(sandbox?'&':'?')+'checkout=returned',cancel_url:returnUrl,
    integration_identifier:'vimbre_'+(sandbox?'sandbox':'live')+'_'+suffix,
   },{idempotencyKey:'vimbre-'+(sandbox?'test':'live')+'-checkout-'+account.checkout_token+'-'+offer+'-'+input.plan+(interval==='year'?'-year':'')})
   return Response.json({url:session.url},{headers})
 }catch(e){console.error('billing_checkout_error',e instanceof Error?e.message:String(e));return Response.json({error:'Billing could not be updated. Your workspace has not changed.'},{status:503,headers})}
}
}
const testHandler=makeHandler(true),liveHandler=makeHandler(false)
Deno.serve(req=>{const path=new URL(req.url).pathname;return(path.endsWith('/sandbox')||path.endsWith('/webhook'))?testHandler(req):liveHandler(req)})
