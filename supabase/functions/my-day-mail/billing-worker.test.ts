import {describe,it,expect} from 'vitest'
import {trialMail,deliverBillingTrials,type BillingTrialJob} from './billing-worker'
const base:BillingTrialJob={id:'mail-1',email:'customer@example.invalid',name:'Amara Onuoha',kind:'started',plan:'Starter',amount:29,trial_ends_at:'2026-12-14T17:30:00Z',campaign:'cyber-monday-2026'}
describe('trial confirmation and reminder emails',()=>{
 it('confirms the discounted first charge, regular renewal and no-code claim',()=>{
  const m=trialMail(base)
  expect(m.title).toMatch(/Cyber Monday subscription is confirmed/)
  expect(m.body).toContain('14-day Starter trial')
  expect(m.body).toContain('£14.50')
  expect(m.body).toContain('£29.00')
  expect(m.body).toContain('No promotional code is required')
  expect(m.body).toContain('14 December 2026')
  expect(m.body).toContain('Otherwise, your trial subscription ends without a charge')
  expect(m.html).toContain('Manage your subscription')
  expect(m.html).toContain('https://vimbre.com/app/billing')
 })
 it.each([['Growth',99,'£49.50'],['Business',249,'£124.50']] as const)(
  'shows the %s first paid month at its discounted price',(plan,amount,offer)=>{
   const mail=trialMail({...base,plan,amount})
   expect(mail.body).toContain(offer)
   expect(mail.html).toContain(offer)
 })
 it('renders Black Friday confirmation and reminder without changing Cyber Monday',()=>{
  const started=trialMail({...base,campaign:'black-friday-2026'})
  const reminder=trialMail({...base,campaign:'black-friday-2026',kind:'ending'})
  expect(started.title).toContain('Black Friday')
  expect(started.html).toContain('BLACK FRIDAY')
  expect(started.body).toContain('£14.50')
  expect(started.body).toContain('renew at £29.00 per month')
  expect(reminder.body).toContain('ensure a valid payment method')
  expect(trialMail(base).html).toContain('CYBER MONDAY')
 })
 it('names the Christmas offer in confirmation and reminder, with the first billing period discounted',()=>{
  const started=trialMail({...base,campaign:'late-december-2026'})
  const ending=trialMail({...base,campaign:'late-december-2026',kind:'ending'})
  expect(started.title).toContain('Christmas offer')
  expect(started.html).toContain('CHRISTMAS OFFER · 50% OFF')
  expect(started.body).toContain('£14.50')
  expect(started.body).toContain('renew at £29.00 per month')
  expect(ending.body).toContain('Christmas offer discount')
  expect(trialMail({...base,campaign:'late-december-2026',interval:'year',amount:348}).body).toContain('50% off £348.00')
  expect(trialMail({...base,campaign:'late-december-2026',interval:'year',amount:348}).body).toContain('renew at £348.00 per year')
 })
 it('sends the Black Friday confirmation to the claimed address once',async()=>{
  const states:string[]=[]
  const sent:Array<{email:string;title:string;html:string}>=[]
  await deliverBillingTrials({rpc:async(operation,_id,state)=>{
   if(operation==='claim')return [{...base,campaign:'black-friday-2026'}]
   states.push(state!)
   return {}
  },send:async job=>{sent.push(job);return new Response(null,{status:201})}})
  expect(sent).toHaveLength(1)
  expect(sent[0].email).toBe('customer@example.invalid')
  expect(sent[0].title).toContain('Black Friday')
  expect(sent[0].html).toContain('£14.50')
  expect(states).toEqual(['sent'])
 })
 it('renders a trial-ending reminder with date and payment instructions',()=>{
  const m=trialMail({...base,kind:'ending'})
  expect(m.title).toContain('ends tomorrow')
  expect(m.body).toContain('£14.50')
  expect(m.body).toContain('ensure a valid payment method')
 })
 it('does not advertise a Cyber Monday discount for an ordinary trial',()=>{
  const m=trialMail({...base,campaign:null})
  expect(m.body).not.toContain('50%')
  expect(m.body).not.toContain('£14.50')
  expect(m.body).toContain('£29.00')
 })
 it('escapes user supplied names and rejects unknown plan names in HTML',()=>{
  const m=trialMail({...base,name:'<img src=x onerror=alert(1)>',plan:'<script>alert(1)</script>'})
  expect(m.html).not.toContain('<img')
  expect(m.html).not.toContain('<script>')
  expect(m.html).toContain('&lt;img')
  expect(m.body).toContain('your selected trial')
 })
 it('keeps regular trials free of campaign pricing when campaign metadata is unrecognized',()=>{
  const email=trialMail({...base,campaign:'unrelated-promotion'})
  expect(email.body).not.toContain('50%')
  expect(email.html).not.toContain('CYBER MONDAY')
 })
 it('does not insert unescaped HTML or replace plan prices with user content',()=>{
  const email=trialMail({...base,name:'<script>alert(1)</script>',plan:'Starter'})
  expect(email.html).not.toContain('<script>')
  expect(email.html).toContain('&lt;script&gt;')
  expect(email.body).toContain('£14.50')
 })
 it('reports the exact first discounted month separately from monthly renewal',()=>{
  const email=trialMail(base)
  expect(email.body).toContain('renew at £29.00 per month')
  expect(email.html).toContain('first paid month')
 })
 it('marks an accepted message as sent once',async()=>{
  const states:string[]=[]
  const sent:Array<{html:string;body:string}>=[]
  await deliverBillingTrials({rpc:async(op,_id,state)=>{
   if(op==='claim')return [base]
   states.push(state!)
   return {}
  },send:async job=>{sent.push(job);return new Response(null,{status:201})}})
  expect(sent).toHaveLength(1)
  expect(sent[0].html).toContain('CYBER MONDAY')
  expect(sent[0].body).toContain('£14.50')
  expect(states).toEqual(['sent'])
 })
 it('holds a provider 500 response for review rather than retrying blindly',async()=>{
  const states:string[]=[]
  await deliverBillingTrials({rpc:async(operation,_id,state)=>{
   if(operation==='claim')return [base]
   states.push(state!)
   return {}
  },send:async()=>new Response(null,{status:503})})
  expect(states).toEqual(['uncertain'])
 })
 it('retries only an explicit rate-limit response',async()=>{
  const states:string[]=[]
  await deliverBillingTrials({rpc:async(operation,_id,state)=>{
   if(operation==='claim')return [base]
   states.push(state!)
   return {}
  },send:async()=>new Response(null,{status:429})})
  expect(states).toEqual(['failed'])
 })
 it('rejects an invalid job without contacting the provider',async()=>{
  const states:string[]=[]
  let calls=0
  await deliverBillingTrials({rpc:async(operation,_id,state)=>{
   if(operation==='claim')return [{...base,amount:0}]
   states.push(state!)
   return {}
  },send:async()=>{calls++;return new Response(null,{status:201})}})
  expect(calls).toBe(0)
  expect(states).toEqual(['rejected'])
 })
 it('does not retry a provider response with uncertain delivery status',async()=>{
  const states:string[]=[]
  await deliverBillingTrials({rpc:async(op,_id,state)=>{
   if(op==='claim')return [base]
   states.push(state!)
   return {}
  },send:async()=>{throw new Error('Timeout')}})
  expect(states).toEqual(['uncertain'])
 })
})
