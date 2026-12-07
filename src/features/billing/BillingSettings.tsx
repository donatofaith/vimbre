import {BillingPlanCards,type BillingInterval} from './BillingPlanCards'
import {FreeWorkspacePlan,useBillingAccess} from './BillingAccess'
import {plans} from '../public/landing-content'
import {useCallback,useEffect,useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {supabase} from '../../lib/supabase'
import {useAuth} from '../auth/AuthProvider'
import {Button} from '../../components/ui/Button'
import './billing.css'
type Billing={ready:boolean;status:string;trial_ends_at:string;period_ends_at:string|null;subscription_id:string|null;customer_id:string|null;members:number;price_id:string|null;cancel_at_period_end:boolean;has_payment_method:boolean;checked_at?:string;trial_consumed?:boolean;trial_days?:number;trial_requires_card?:boolean;black_friday?:{available_now:boolean;configured:boolean};december_offer?:{available_now:boolean;configured:boolean}}
const choices=[{key:'starter',name:'Starter',sandbox:{month:'price_1UZdwT37hPqNQsXzKXwxDQvr',year:'price_1Ui3Jl37hPqNQsXzcJZ8krXc'},live:{month:'price_1UVUXb4AwSci2kG6vvor5nsm',year:'price_1Ui3Rv4AwSci2kG6edz7DyMU'},amount:29,seats:10},{key:'growth',name:'Growth',sandbox:{month:'price_1UZdwU37hPqNQsXzzeLVv51e',year:'price_1Ui3Jy37hPqNQsXzwnNa6mqO'},live:{month:'price_1UVUXg4AwSci2kG6AX2jfzEK',year:'price_1Ui3S44AwSci2kG6pvtzH6YK'},amount:99,seats:50},{key:'business',name:'Business',sandbox:{month:'price_1UZdwY37hPqNQsXzPihmSZKI',year:'price_1Ui3K337hPqNQsXz6UULPYTL'},live:{month:'price_1UVUXm4AwSci2kG6lxKPqCNa',year:'price_1Ui3Rh4AwSci2kG6lSfPdcdG'},amount:249,seats:250}]
async function call(operation:string,plan?:string,interval?:BillingInterval){const params=new URLSearchParams(window.location.search);const sandbox=params.get('billing')==='sandbox';const sandboxCampaign=sandbox&&params.get('campaign')==='black-friday-2026'?'black-friday-2026':undefined;const r=await supabase.functions.invoke('stripe-billing'+(sandbox?'/sandbox':''),{body:{operation,plan,interval,...(sandboxCampaign?{sandbox_campaign:sandboxCampaign}:{})}});if(r.error){let text='Billing could not be loaded. Please try again.';try{const body=await r.error.context?.json();if(typeof body?.error==='string')text=body.error}catch{}throw Error(text)}return r.data as Billing&{url?:string}}
export function BillingSettings(){
 const access=useBillingAccess()
 const [params,setParams]=useSearchParams()
 const [pending,setPending]=useState<{operation:string;plan:string;interval:BillingInterval}|null>(null)
 const signup=params.get('flow')==='signup'||(params.get('billing')!=='sandbox'&&Boolean(access?.data?.needs_choice))
 const comparing=signup||params.get('view')==='plans'||Boolean(params.get('plan'))
 const backParams=new URLSearchParams(params)
 backParams.delete('view')
 backParams.delete('plan')
 const backToBilling='/app/billing'+(backParams.size?'?'+backParams.toString():'')
 function showPlans(){setPending(null);setParams(previous=>{const next=new URLSearchParams(previous);next.set('view','plans');return next})}

 const {company,profile}=useAuth();const [data,setData]=useState<Billing|null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState('');const [now,setNow]=useState(Date.now)
 const sandbox=new URLSearchParams(window.location.search).get('billing')==='sandbox'
 const owner=Boolean(company&&profile&&company.created_by===profile.id)
 const enabled=owner
 const reload=useCallback(async()=>{setBusy('refresh');setError('');try{const value=await call('status');await access?.reload();setData(value);setNow(Date.now())}catch(e){setError((e as Error).message)}finally{setBusy('')}},[])
 useEffect(()=>{if(!enabled)return;let cancelled=false;void call('status').then(value=>{if(!cancelled){setData(value);setNow(Date.now())}}).catch(e=>{if(!cancelled)setError(e.message)});return()=>{cancelled=true}},[enabled,company?.id])
 // Reconcile after returning from Stripe, including browser back/forward cache restores.
 useEffect(()=>{if(!enabled)return;const refresh=()=>{if(document.visibilityState==='visible')void reload()};window.addEventListener('pageshow',refresh);window.addEventListener('focus',refresh);return()=>{window.removeEventListener('pageshow',refresh);window.removeEventListener('focus',refresh)}},[enabled,reload])
 async function open(operation:string,plan?:string,interval?:BillingInterval){setBusy(plan??operation);setError('');try{const result=await call(operation,plan,interval);const url=new URL(result.url??'');if(url.protocol!=='https:'||!['checkout.stripe.com','billing.stripe.com'].includes(url.hostname))throw Error('Billing could not be opened. Please try again.');window.location.assign(url.href)}catch(e){setError((e as Error).message)}finally{setBusy('')}}
 const trialEnd=data?Date.parse(data.trial_ends_at):0;const inTrial=(sandbox||data?.status==='trialing')&&trialEnd>now
 const existing=Boolean(data?.subscription_id&&!['canceled','incomplete_expired','unsubscribed'].includes(data.status));const trialAvailable=!existing&&!data?.trial_consumed
 const selected=choices.flatMap(plan=>(['month','year'] as const).map(interval=>({plan,interval,price:(sandbox?plan.sandbox:plan.live)[interval]}))).find(choice=>choice.price===data?.price_id);const requested=choices.find(p=>p.key===new URLSearchParams(window.location.search).get('plan'));const intervalParam=new URLSearchParams(window.location.search).get('interval');const requestedInterval:BillingInterval=intervalParam==='year'?'year':intervalParam==='month'?'month':selected?.interval??'month'
 const effective=access?.data?.plan;const currentPlan=sandbox?(existing?selected?.plan.key:undefined)??'free':effective==='trial'?selected?.plan.key:effective??(existing?selected?.plan.key:undefined);const current=plans.find(p=>p.name.toLowerCase()===currentPlan);const currentInterval:BillingInterval=selected?.interval??requestedInterval;const complimentary=sandbox?undefined:access?.data?.access_ends_at;
 const date=(value:string)=>new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})
 const status=data?.status==='trialing'?'Free trial':data?.status==='active'?'Active':data?.status==='unsubscribed'?'No paid subscription':data?.status==='past_due'?'Payment overdue':data?.status==='canceled'?'Cancelled':data?.status?.replaceAll('_',' ')
 const review=choices.find(plan=>plan.key===pending?.plan);const reviewAmount=review?(pending?.interval==='year'?review.amount*12:review.amount):0;const reviewUnit=pending?.interval==='year'?'year':'month'
 const trialOffer=sandbox?trialEnd-now>=48*60*60*1000:trialAvailable
 const trialReady=sandbox||!trialOffer||(data?.trial_days===14&&data.trial_requires_card===false)
 const offerLabel=data?.december_offer?.available_now?'December offer':!sandbox&&data?.black_friday?.available_now?'Black Friday':undefined
 const blackOffer=Boolean(offerLabel&&pending?.operation==='checkout'&&pending.interval==='month')
 return <div className="billing-page">
  {(!comparing||!signup)&&<Link className="button button-secondary return-button" to={comparing?backToBilling:'/app/settings'} onClick={()=>setPending(null)}><span aria-hidden="true">←</span>{comparing?'Back to billing':'Back to settings'}</Link>}
  <header className="page-heading"><h1>{comparing?'Choose a plan':'Billing'}</h1></header>
  {sandbox&&<p className="ho-banner">Test mode · No real payments.</p>}
  {!owner?<p>Only the company owner can manage subscriptions.</p>:<>
   {(!data||(!sandbox&&!currentPlan&&!access?.error))&&!error&&<p role="status">Loading billing details…</p>}
   {error&&<p role="alert" className="field-error">{error}</p>}
   {data&&!data.ready&&<p>Billing is temporarily unavailable. Please try again later.</p>}
   {!comparing&&data&&<section className="card billing-summary" aria-label="Current plan">
    <div>
     <p>Current plan</p>
     <h2>{current?.name??selected?.plan.name??'Workspace subscription'}</h2>
     {complimentary?<p>{complimentary==='infinity'?'Lifetime access':'Access until '+date(complimentary)}</p>
      :currentPlan!=='free'&&<p>{inTrial?'Trial ends '+date(data.trial_ends_at)
       :data.cancel_at_period_end&&data.period_ends_at?'Subscription ends '+date(data.period_ends_at)
       :data.status==='active'&&data.period_ends_at?'Renews '+date(data.period_ends_at)+(selected?' · £'+(selected.interval==='year'?selected.plan.amount*12:selected.plan.amount)+'/'+selected.interval:''):status}</p>}
    </div>
    <div className="form-actions">
     {data.customer_id&&(existing||currentPlan!=='free')&&<Button disabled={Boolean(busy)||!data.ready} onClick={()=>void open('portal')}>Manage subscription</Button>}
     <Button variant={existing?'secondary':undefined} onClick={showPlans}>{existing||currentPlan&&currentPlan!=='free'?'Change plan':'View plans'}</Button>
    </div>
   </section>}
   {!comparing&&error&&<Button variant="secondary" disabled={Boolean(busy)} onClick={()=>void reload()}>Retry billing</Button>}
   {comparing&&<>
    {existing&&requested&&requested.key!==selected?.plan.key&&!review&&<section className="card billing-summary">
     <div><h2>Change to {requested.name}</h2><p>£{requested.amount}/month · Up to {requested.seats} people</p></div>
     <Button disabled={Boolean(busy)||!data?.ready||(data?.members??0)>requested.seats} onClick={()=>setPending({operation:'portal',plan:requested.key,interval:requestedInterval})}>Review plan change</Button>
    </section>}
    {review&&pending?<section className="card billing-summary" aria-label="Review plan">
     <div><h2>{review.name} · £{reviewAmount}/{reviewUnit}</h2>
      {blackOffer&&<p>{offerLabel}: £{(review.amount/2).toFixed(2)} for the first paid month, then £{review.amount}/month. Confirm the discount in Stripe before subscribing.</p>}
      <p>{pending.operation==='portal'?'Review the effective date and any charges in Stripe before confirming.'
       :trialOffer?sandbox?'Add a card to continue. You’ll pay £'+reviewAmount+'/'+reviewUnit+' after your trial ends on '+date(data!.trial_ends_at)+', unless you cancel.'
       :'Start a 14-day free trial. No card is required. If you don’t add a payment method, the trial ends without a charge. The paid plan costs £'+(blackOffer?(review.amount/2).toFixed(2)+' for the first paid month, then £'+review.amount+'/month':reviewAmount+'/'+reviewUnit)+'.'
       :'You’ll pay £'+(blackOffer?(review.amount/2).toFixed(2)+' for the first paid month, then £'+review.amount+'/month':reviewAmount+'/'+reviewUnit)+' starting at checkout. A card is required.'}</p>
     </div>
     {pending.operation==='checkout'&&!trialReady&&<p>The 14-day trial is temporarily unavailable. You can keep using the Free plan.</p>}
     <div className="form-actions">
      <Button disabled={Boolean(busy)||!data?.ready||(pending.operation==='checkout'&&!trialReady)} onClick={()=>void open(pending.operation,pending.plan,pending.interval)}>Continue to Stripe</Button>
      <Button variant="secondary" disabled={Boolean(busy)} onClick={()=>setPending(null)}>Back to plans</Button>
     </div>
    </section>:<BillingPlanCards currentPlan={currentPlan??(data&&!existing?'free':undefined)} members={data?.members??0} busy={busy} ready={Boolean(data?.ready)} existing={existing} interval={pending?.interval??requestedInterval??currentInterval} onIntervalChange={interval=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('interval',interval);return next})} offerLabel={offerLabel} onOpen={(operation,plan,interval)=>plan?setPending({operation,plan,interval:interval??requestedInterval}):void open(operation)}/>}
   </>}
   {!review&&<FreeWorkspacePlan section="code"/>}
  </>}
 </div>
}
