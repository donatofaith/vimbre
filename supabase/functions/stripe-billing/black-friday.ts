/** 23–27 November 2026 in Europe/London (GMT); exclusive Saturday end. */
export const BLACK_FRI_2026 = {
 id:'black-friday-2026',
 startsAt:Date.parse('2026-11-23T00:00:00.000Z'),
 endsAt:Date.parse('2026-11-28T00:00:00.000Z'),
 eligible:['starter','growth','business'] as const
} as const
export function blackCheckoutEligibility(input:{sandbox:boolean;enabled:boolean;couponId:string;plan:string;now?:number;sandboxPreview?:boolean}){
 const now=input.now??Date.now()
 if(!input.enabled)return null
 if(input.sandbox ? !input.sandboxPreview : (now<BLACK_FRI_2026.startsAt||now>=BLACK_FRI_2026.endsAt))return null
 if(!BLACK_FRI_2026.eligible.some(plan=>plan===input.plan))return null
 if(!/^[a-zA-Z0-9_-]{6,100}$/.test(input.couponId))return null
 return {id:BLACK_FRI_2026.id,couponId:input.couponId}
}
export function isValidBlackCoupon(c:{valid?:boolean;livemode?:boolean;percent_off?:number|null;duration?:string;duration_in_months?:number|null;redeem_by?:number|null},expectedLive=true){
 return c.valid===true&&c.livemode===expectedLive&&c.percent_off===50&&c.duration==='repeating'&&
  c.duration_in_months===1&&c.redeem_by===BLACK_FRI_2026.endsAt/1000
}
