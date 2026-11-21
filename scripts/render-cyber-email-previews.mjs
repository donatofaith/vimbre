import {mkdirSync,writeFileSync} from 'node:fs'
import {trialMail} from '../supabase/functions/my-day-mail/billing-worker.ts'

const destination='artifacts/cyber-monday-email-previews'
mkdirSync(destination,{recursive:true})
const plans=[
 ['starter',29],['growth',99],['business',249]
]
let exported=0
for(const [plan,amount] of plans){
 for(const kind of ['started','ending']){
  const email=trialMail({
   id:'synthetic-'+plan+'-'+kind,
   email:'preview@example.invalid',
   name:'Alex Example',
   kind,
   plan:plan[0].toUpperCase()+plan.slice(1),
   amount,
   trial_ends_at:'2026-12-14T17:30:00.000Z',
   campaign:'cyber-monday-2026'
  })
  const name=plan+'-'+kind
  writeFileSync(destination+'/'+name+'.html',email.html)
  writeFileSync(destination+'/'+name+'.txt','Subject: '+email.title+'\n\n'+email.body+'\n')
  exported++
 }
}
for(const kind of ['started','ending']){
 const email=trialMail({
  id:'synthetic-regular-'+kind,
  email:'preview@example.invalid',
  name:'Alex Example',
  kind,
  plan:'Starter',
  amount:29,
  trial_ends_at:'2026-12-14T17:30:00.000Z',
  campaign:null
 })
 writeFileSync(destination+'/regular-'+kind+'.html',email.html)
 writeFileSync(destination+'/regular-'+kind+'.txt','Subject: '+email.title+'\n\n'+email.body+'\n')
 exported++
}
writeFileSync(destination+'/README.txt',[
 'Vimbre synthetic email previews',
 'These files were rendered from the same tested billing-worker templates used by the Brevo dispatcher.',
 'All names, IDs, dates and addresses are fictional. No network or customer email delivery occurs.',
 'Open the .html files locally to view the branded design; use .txt to inspect plain-text fallback.',
 'Eight previews total: six Cyber Monday messages across three plans and two regular-trial controls.'
].join('\n')+'\n')
console.log('Rendered '+exported+' synthetic billing email previews into '+destination)
