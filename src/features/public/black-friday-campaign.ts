/** UK is on GMT during the November 2026 Black Friday window. End is exclusive. */
export const BLACK_FRIDAY = {
 id:'black-friday-2026',percent:50,timezone:'Europe/London',
 startsAt:'2026-11-23T00:00:00.000Z',endsAt:'2026-11-28T00:00:00.000Z',
 eligiblePlans:['starter','growth','business'] as const,trialDays:14
} as const
export function blackFridayActive(now=Date.now()){
 return now>=Date.parse(BLACK_FRIDAY.startsAt)&&now<Date.parse(BLACK_FRIDAY.endsAt)
}
export function blackFridayPreview(search:string,hostname:string){
 return hostname.endsWith('.vercel.app')&&new URLSearchParams(search).get('black_friday_preview')==='1'
}
export function selectCampaign(input:{blackLive:boolean;blackPreview:boolean;cyberLive:boolean;cyberPreview:boolean}){
 if(input.cyberLive)return 'cyber'
 if(input.blackLive)return 'black'
 if(input.blackPreview)return 'black'
 if(input.cyberPreview)return 'cyber'
 return null
}
export function blackDiscountable(name:string){return (BLACK_FRIDAY.eligiblePlans as readonly string[]).includes(name.toLowerCase())}
