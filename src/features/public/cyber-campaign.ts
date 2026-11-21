export const CYBER_MONDAY = {
 id:'cyber-monday-2026', percent:50, timezone:'Europe/London',
 startsAt:'2026-11-30T00:00:00.000Z', endsAt:'2026-12-01T00:00:00.000Z',
 eligiblePlans:['starter','growth','business'] as const,
 trialDays:14
} as const
export function campaignActive(now:number=Date.now()){
 return now>=Date.parse(CYBER_MONDAY.startsAt)&&now<Date.parse(CYBER_MONDAY.endsAt)
}
export function previewCampaign(search:string,hostname:string){
 return hostname.endsWith('.vercel.app')&&new URLSearchParams(search).get('cyber_preview')==='1'
}
// Preview is display-only and scoped to a Vercel deployment and browser tab.
export const CYBER_PREVIEW_SESSION_KEY='vimbre:cyber-monday-preview-2026'
type PreviewStorage={getItem(key:string):string|null;setItem(key:string,value:string):void}
export function retainCyberPreview(search:string,hostname:string,storage?:PreviewStorage|null){
 if(!hostname.endsWith('.vercel.app'))return false
 const explicit=previewCampaign(search,hostname)
 try{
  if(explicit)storage?.setItem(CYBER_PREVIEW_SESSION_KEY,'1')
  return explicit||storage?.getItem(CYBER_PREVIEW_SESSION_KEY)==='1'
 }catch{return explicit}
}
/** Cross-tab QA handoff on the same Vercel preview host, expiring after six hours. */
const PREVIEW_TTL_MS=6*60*60*1000
export function retainCyberPreviewAcrossTabs(
 search:string,hostname:string,session?:PreviewStorage|null,durable?:PreviewStorage|null,now=Date.now()
){
 if(!hostname.endsWith('.vercel.app'))return false
 const key=CYBER_PREVIEW_SESSION_KEY
 const read=(store?:PreviewStorage|null)=>{try{return store?.getItem(key)??null}catch{return null}}
 const explicit=previewCampaign(search,hostname)
 const stored=read(durable)
 const expiry=stored===null?null:Number(stored)
 const persisted=expiry!==null&&Number.isFinite(expiry)&&expiry>now&&expiry<=now+PREVIEW_TTL_MS
 // The tab-only marker works if durable storage is blocked, but may not bypass an expired deadline.
 const inTab=read(session)==='1'&&(expiry===null||persisted)
 const active=explicit||inTab||persisted
 if(active){
  try{session?.setItem(key,'1')}catch{/* Storage is optional. */}
  // Start a six-hour preview on explicit opt-in, never renew the expiry during navigation.
  if(explicit||inTab&&expiry===null){
   try{durable?.setItem(key,String(now+PREVIEW_TTL_MS))}catch{/* Storage is optional. */}
  }
 }
 return active
}
export function browserCyberPreview(search?:string){
 if(typeof window==='undefined')return false
 let session:PreviewStorage|undefined,durable:PreviewStorage|undefined
 try{session=window.sessionStorage}catch{/* Browser storage may be disabled. */}
 try{durable=window.localStorage}catch{/* Browser storage may be disabled. */}
 return retainCyberPreviewAcrossTabs(search??window.location.search,window.location.hostname,session,durable)
}
export function discountedPrice(amount:number){return amount/2}
export function discountable(name:string){return (CYBER_MONDAY.eligiblePlans as readonly string[]).includes(name.toLowerCase())}
export function pounds(amount:number){return new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',minimumFractionDigits:2,maximumFractionDigits:2}).format(amount)}
