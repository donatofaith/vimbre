export type BillingTrialJob={
 id:string;email:string;name:string;kind:'started'|'ending';
 plan:string;amount:number;trial_ends_at:string;
 campaign?:string|null
}
type Mail={title:string;body:string;html:string}
type Deps={rpc:(operation:string,id?:string,state?:string)=>Promise<unknown>;send:(job:BillingTrialJob&Mail)=>Promise<Response>}
const BILLING='https://vimbre.com/app/billing'
const CAMPAIGN='cyber-monday-2026'
function safeName(value:string){const first=(value||'').trim().split(/\s+/)[0];return first&&first.length<=60?first:'there'}
function safePlan(value:string){return ['Starter','Growth','Business'].includes(value)?value:'your selected'}
function htmlEscape(value:string){return value.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]||ch))}
const money=(value:number)=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',minimumFractionDigits:2,maximumFractionDigits:2}).format(value)
export function trialMail(job:BillingTrialJob):Mail {
 if(!Number.isFinite(job.amount)||job.amount<=0||Number.isNaN(Date.parse(job.trial_ends_at)))throw Error('Invalid billing reminder data')
 const plan=safePlan(job.plan),name=safeName(job.name),ending=job.kind==='ending'
 const cyber=job.campaign===CAMPAIGN
 const regular=money(job.amount),discounted=money(Math.round(job.amount*50)/100)
 const date=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/London'}).format(new Date(job.trial_ends_at))
 const hour=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/London',hour12:false}).format(new Date(job.trial_ends_at))
 const startTitle=cyber?'Your Vimbre trial is active — Cyber Monday offer confirmed':'Your 14-day Vimbre trial has started'
 const endingTitle=cyber?'Your Vimbre trial ends tomorrow — your 50% offer is saved':'Your Vimbre trial ends tomorrow'
 const title=ending?endingTitle:startTitle
 const heading=ending?'Your Vimbre trial ends tomorrow':cyber?'Your Cyber Monday offer is confirmed':'Your Vimbre trial has started'
 const intro=ending
  ?'Your '+plan+' trial ends on '+date+' at '+hour+' UK time.'
  :'Your 14-day '+plan+' trial is now active. It ends on '+date+' at '+hour+' UK time.'
 const charge=cyber
  ?'Your first paid month will be '+discounted+' (50% off the usual '+regular+'). Subsequent months renew at '+regular+' per month, plus any applicable tax, unless you cancel.'
  :'After your trial, your subscription renews at '+regular+' per month, plus any applicable tax, unless you cancel.'
 const next=ending
  ?'To keep your plan, add a valid payment method in Billing before your trial ends. If you already added one, no action is needed.'
  :'There is nothing to pay today. A payment method is not required to start your free trial.'
 const cancellation='If you have a valid payment method on file, Stripe will attempt the first payment when the trial ends. Without one, the subscription is cancelled without a charge and your workspace returns to the Free plan. You can cancel before your trial ends.'
 const paragraphs=[
  'Hello '+name+',',
  intro,
  ...(cyber?['Your 50% Cyber Monday discount has been applied automatically — no promo code is needed.']:[]),
  charge,
  next,
  cancellation,
  'Manage your subscription: '+BILLING,
  'Need help? Email support@vimbre.com.'
 ]
 const body=paragraphs.join('\n\n')
 const line=(value:string)=>'<p style="margin:0 0 17px;color:#3b4f68;font-size:15px;line-height:1.7">'+htmlEscape(value)+'</p>'
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+htmlEscape(title)+'</title></head>'+
 '<body style="margin:0;padding:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;">'+
 '<div style="display:none;max-height:0;overflow:hidden;opacity:0;">'+htmlEscape(cyber?'Your first month is half price after your 14-day trial.':'Your trial details and billing information.')+'</div>'+
 '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f4f7fb;padding:32px 12px"><tr><td align="center">'+
 '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;background:#fff;border:1px solid #e4eaf2;border-radius:16px;overflow:hidden"><tr><td style="padding:30px 30px 12px">'+
 '<div style="color:#0b1424;font-size:27px;font-weight:800;letter-spacing:-1px">Vimbre<span style="color:#2563eb">.</span></div>'+
 '<div style="margin-top:32px;font-size:12px;font-weight:bold;letter-spacing:1.4px;color:#2563eb;text-transform:uppercase">Subscription confirmation</div>'+
 '<h1 style="font-size:26px;line-height:1.24;letter-spacing:-.6px;color:#0b1424;margin:14px 0 24px">'+htmlEscape(heading)+'</h1>'+
 line('Hello '+name+',')+line(intro)+
 (cyber?'<div style="border-radius:10px;background:#eff6ff;border:1px solid #cfe0ff;padding:18px;margin:12px 0 24px"><div style="font-size:13px;font-weight:bold;color:#1d4ed8">CYBER MONDAY · 50% OFF</div><div style="font-size:25px;font-weight:bold;color:#0b1424;margin-top:8px">'+htmlEscape(discounted)+' <span style="font-size:14px;font-weight:normal;color:#64748b">first paid month</span></div><div style="font-size:13px;color:#44566f;margin-top:8px">Usual price '+htmlEscape(regular)+' / month · automatic discount</div></div>':'')+
 line(charge)+line(next)+line(cancellation)+
 '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:25px 0"><tr><td bgcolor="#2563eb" style="border-radius:9px"><a href="'+BILLING+'" style="display:inline-block;padding:15px 22px;color:#fff;text-decoration:none;font-size:15px;font-weight:bold">Manage your subscription</a></td></tr></table>'+
 '<p style="color:#53657d;font-size:13px;line-height:1.7;margin:0 0 25px">Need help? <a href="mailto:support@vimbre.com" style="color:#2563eb;text-decoration:underline">Contact Vimbre Support</a>.</p>'+
 '</td></tr></table><p style="font-size:12px;color:#7c8ea3;text-align:center;line-height:1.6;padding:18px 0">Vimbre · Work continuity software<br>Subscription and billing notification</p></td></tr></table></body></html>'
 return {title,body,html}
}
export async function deliverBillingTrials(d:Deps){
 const jobs=await d.rpc('claim') as BillingTrialJob[]
 if(!Array.isArray(jobs))throw Error('Billing reminder queue unavailable')
 for(const job of jobs){
  let mail:Mail
  try{mail=trialMail(job)}catch{
   // Invalid source data must never be sent or retried without review.
   await d.rpc('finish',job.id,'rejected')
   continue
  }
  let state='uncertain'
  try{
   const response=await d.send({...job,...mail})
   // Brevo can accept a message before an upstream 5xx response or timeout.
   // Retry only a clear rate-limit response; ambiguous outcomes need review.
   state=response.ok?'sent':response.status===429?'failed':response.status>=500?'uncertain':'rejected'
  }catch{/* Network failure: acceptance is unknown; do not send twice. */}
  await d.rpc('finish',job.id,state)
 }
}
