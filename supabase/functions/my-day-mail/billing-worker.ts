type Job={id:string;email:string;name:string;kind:'started'|'ending';plan:string;amount:number;trial_ends_at:string}
type Deps={rpc:(operation:string,id?:string,state?:string)=>Promise<unknown>;send:(job:Job&{title:string;body:string})=>Promise<Response>}
export function trialMail(job:Job){
 const end=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'UTC',timeZoneName:'short'}).format(new Date(job.trial_ends_at))
 const ending=job.kind==='ending'
 const title=ending?`Your ${job.plan} trial ends tomorrow`:'Your 14-day Vimbre trial has started'
 const price=`£${job.amount.toFixed(2)} per month`
 const intro=ending?`Your 14-day ${job.plan} trial ends on ${end}.`:`Your 14-day ${job.plan} trial is active. It ends on ${end}.`
 const payment=ending
  ? `To keep your ${job.plan} plan, add a payment method in Billing before the trial ends. If you've already added one, you don't need to add it again.`
  : `No payment is due during your trial. You can add a payment method in Billing if you'd like to keep your ${job.plan} plan after the trial.`
 return {title,body:`${intro}\n\n${payment}\n\nAfter the trial, ${job.plan} costs ${price}, plus any applicable tax. If a valid payment method is on file, Stripe will attempt the first charge after the trial ends unless you cancel before then. Without a payment method, the trial ends without a charge and your workspace returns to the Free plan. Your saved records and manual work remain available.\n\nManage billing, add a card or cancel: https://vimbre.com/app/billing\n\nQuestions? support@vimbre.com`}
}
export async function deliverBillingTrials(d:Deps){
 const jobs=await d.rpc('claim') as Job[]
 if(!Array.isArray(jobs))throw Error('Billing reminder queue unavailable')
 for(const job of jobs){let state='uncertain';try{const response=await d.send({...job,...trialMail(job)});state=response.ok?'sent':response.status===429||response.status>=500?'failed':'rejected'}catch{/* Do not retry an ambiguous provider acceptance. */}await d.rpc('finish',job.id,state)}
}
