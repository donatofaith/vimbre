import {it,expect} from 'vitest'
import {deliverBillingTrials,trialMail} from './billing-worker'
const job={id:'fixture',email:'billing@example.invalid',name:'Owner',kind:'ending' as const,plan:'Starter',amount:29,trial_ends_at:'2026-10-31T12:00:00Z'}
it('explains the charge, date, frequency and how to cancel',()=>{const mail=trialMail(job);expect(mail.title).toBe('Your Starter trial ends tomorrow');expect(mail.body).toContain('£29.00 per month');expect(mail.body).toContain('31 October 2026');expect(mail.body).toContain('https://vimbre.com/app/billing');expect(mail.body).toContain('the trial ends without a charge');expect(mail.body).toContain('To keep your Starter plan, add a payment method in Billing before the trial ends.');expect(mail.body).toContain('unless you cancel before then')})
it('does not blindly retry an uncertain email send',async()=>{const states:string[]=[];await deliverBillingTrials({rpc:async(op,_id,state)=>{if(op==='claim')return[job];states.push(state!);return{}},send:async()=>{throw Error('Timeout')}});expect(states).toEqual(['uncertain'])})
it.each([['Starter',29],['Growth',99],['Business',249]] as const)('confirms the selected %s trial and price', (plan,amount)=>{
 const mail=trialMail({...job,kind:'started',plan,amount})
 expect(mail.title).toBe('Your 14-day Vimbre trial has started')
 expect(mail.body).toContain(`Your 14-day ${plan} trial is active.`)
 expect(mail.body).toContain(`£${amount.toFixed(2)} per month`)
 expect(mail.body).toContain('No payment is due during your trial.')
})
