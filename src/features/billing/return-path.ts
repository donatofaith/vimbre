import {browserCyberPreview} from '../public/cyber-campaign'
const allowed=['free','starter','growth','business']
export function billingReturnPath(search:string,fallback='/app'){
 const params=new URLSearchParams(search),plan=params.get('plan')
 const preview=browserCyberPreview(search)
 if(plan&&allowed.includes(plan))return '/app/billing?plan='+plan+(preview?'&cyber_preview=1':'')
 if(preview&&fallback==='/app')return '/app?cyber_preview=1'
 return params.get('flow')==='signup'?'/app':fallback
}
export function billingSignupCallback(origin:string,search:string){
 const url=new URL('/auth/callback',origin),plan=new URLSearchParams(search).get('plan');url.searchParams.set('flow','signup');appendCampaignParams(url,search)
 if(plan&&allowed.includes(plan))url.searchParams.set('plan',plan)
 return url.href
}

const campaignKeys=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','gbraid','wbraid','msclkid']
export function appendCampaignParams(url:URL,search:string){const source=new URLSearchParams(search);for(const key of campaignKeys){const value=source.get(key);if(value&&value.length<=200)url.searchParams.set(key,value)}if(url.hostname.endsWith('.vercel.app')&&browserCyberPreview(search))url.searchParams.set('cyber_preview','1');return url}
export function signupSuccessPath(search:string){const source=new URLSearchParams(search),params=new URLSearchParams(),plan=source.get('plan');if(plan&&allowed.includes(plan))params.set('plan',plan);if(browserCyberPreview(search))params.set('cyber_preview','1');for(const key of campaignKeys){const value=source.get(key);if(value&&value.length<=200)params.set(key,value)}return '/signup/success'+(params.size?'?'+params.toString():'')}
