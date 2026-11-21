import {createClient} from '@supabase/supabase-js'
import {deliverBillingTrials} from '../my-day-mail/billing-worker.ts'
declare const EdgeRuntime:{waitUntil(work:Promise<void>):void}
const service=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
const key=Deno.env.get('BREVO_TRANSACTIONAL_KEY')
// Transactional mail uses the verified Vimbre sender, independently of inbound Gmail forwarding.
const sender='hello@vimbre.com'
Deno.serve(async req=>{
 if(req.method!=='POST')return new Response(null,{status:405})
 const token=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('authorization')??'')?.[1]
 if(!token)return new Response(null,{status:401})
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,'0')).join('')
 const auth=await service.rpc('billing_trial_authorize',{p_hash:hash})
 if(auth.error||auth.data!==true)return new Response(null,{status:401})
 if(!key||!sender)return new Response('Billing email is not configured',{status:503})
 let input:{probe?:boolean}={};try{input=await req.json()}catch{}
 const senderReadiness=async()=>{
  const response=await fetch('https://api.brevo.com/v3/senders',{headers:{'api-key':key},signal:AbortSignal.timeout(10000)})
  if(!response.ok)return {ready:false,reason:'Email provider verification failed',provider_status:response.status}
  const result=await response.json()
  const registered=Array.isArray(result.senders)&&result.senders.some((item:{email?:string})=>item.email?.toLowerCase()===sender.toLowerCase())
  const active=Array.isArray(result.senders)&&result.senders.some((item:{email?:string;active?:boolean})=>item.email?.toLowerCase()===sender.toLowerCase()&&item.active===true)
  return {ready:active,sender_registered:registered,sender_active:active}
 }
 let readiness:{ready:boolean;reason?:string;provider_status?:number;sender_registered?:boolean;sender_active?:boolean}
 try{readiness=await senderReadiness()}catch{
  return Response.json({ready:false,reason:'Email sender readiness check unavailable',emails_sent:0},{status:503})
 }
 if(input.probe===true)return Response.json({...readiness,sender_email:sender,emails_sent:0},{status:readiness.ready?200:503})
 // Do not claim due emails until the sender is registered and active in Brevo.
 // Keeping jobs queued prevents permanent "rejected" states and missed reminders.
 if(!readiness.ready)return Response.json({ready:false,reason:'Billing email sender not verified',emails_sent:0},{status:503})
 EdgeRuntime.waitUntil(deliverBillingTrials({rpc:async(action,id,state)=>{const r=await service.rpc('billing_trial_delivery',{p_action:action,p_id:id??null,p_state:state??null});if(r.error)throw Error('Billing reminder queue unavailable');return r.data},send:job=>fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'Content-Type':'application/json','api-key':key},body:JSON.stringify({sender:{email:sender,name:'Vimbre'},to:[{email:job.email,name:job.name}],subject:job.title,textContent:job.body,htmlContent:job.html,headers:{IdempotencyKey:job.id},replyTo:{email:'support@vimbre.com',name:'Vimbre Support'}}),signal:AbortSignal.timeout(15000)})}).catch(()=>{console.warn('Billing reminder delivery requires review')}))
 return new Response(null,{status:202})
})
