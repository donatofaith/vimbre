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
export function discountedPrice(amount:number){return amount/2}
export function discountable(name:string){return (CYBER_MONDAY.eligiblePlans as readonly string[]).includes(name.toLowerCase())}
export function pounds(amount:number){return new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',minimumFractionDigits:2,maximumFractionDigits:2}).format(amount)}
