/** London uses GMT in December. The end is exclusive. */
export const DECEMBER_2026={
 id:'late-december-2026',
 startsAt:Date.parse('2026-12-07T00:00:00.000Z'),
 endsAt:Date.parse('2027-01-01T00:00:00.000Z'),
 eligible:['starter','growth','business'] as const,
 coupon:{live:'vimbre_late_december_2026_live',sandbox:'vimbre_late_december_2026_sandbox'},
} as const
export function decemberCheckoutEligibility(input:{sandbox:boolean;plan:string;interval?:'month'|'year';now?:number}){
 const now=input.now??Date.now()
 if(now<DECEMBER_2026.startsAt||now>=DECEMBER_2026.endsAt)return null
 if(!DECEMBER_2026.eligible.some(plan=>plan===input.plan))return null
 // The coupon applies once to the first paid billing period, whether that period is monthly or yearly.
 return {id:DECEMBER_2026.id,couponId:input.sandbox?DECEMBER_2026.coupon.sandbox:DECEMBER_2026.coupon.live}
}
