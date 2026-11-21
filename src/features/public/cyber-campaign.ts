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
export function browserCyberPreview(search?:string){
 if(typeof window==='undefined')return false
 let storage:PreviewStorage|undefined
 try{storage=window.sessionStorage}catch{/* Browser storage may be disabled. */}
 return retainCyberPreview(search??window.location.search,window.location.hostname,storage)
}
export function discountedPrice(amount:number){return amount/2}
export function discountable(name:string){return (CYBER_MONDAY.eligiblePlans as readonly string[]).includes(name.toLowerCase())}
export function pounds(amount:number){return new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',minimumFractionDigits:2,maximumFractionDigits:2}).format(amount)}
