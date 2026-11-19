/** 30 November 2026 in Europe/London (GMT). All comparisons are server-side UTC. */
export const CYBER_MON_2026 = {
 id:'cyber-monday-2026',
 startsAt:Date.parse('2026-11-30T00:00:00.000Z'),
 endsAt:Date.parse('2026-12-01T00:00:00.000Z'),
 eligible:['starter','growth','business'] as const
} as const
export function cyberCheckoutEligibility(input:{sandbox:boolean;enabled:boolean;couponId:string;plan:string;now?:number;sandboxPreview?:boolean}){
 const now=input.now??Date.now()
 if(!input.enabled)return null
 // Sandbox campaign simulations are deliberately opt-in and never change live dates.
 if(input.sandbox ? !input.sandboxPreview : (now<CYBER_MON_2026.startsAt||now>=CYBER_MON_2026.endsAt))return null
 if(!CYBER_MON_2026.eligible.some(plan=>plan===input.plan))return null
 if(!/^[a-zA-Z0-9_-]{6,100}$/.test(input.couponId))return null
 return {id:CYBER_MON_2026.id,couponId:input.couponId}
}
export function isValidCyberCoupon(c:{valid?:boolean;livemode?:boolean;percent_off?:number|null;duration?:string;duration_in_months?:number|null;redeem_by?:number|null},expectedLive=true){
 return c.valid===true&&c.livemode===expectedLive&&c.percent_off===50&&c.duration==='repeating'&&
  c.duration_in_months===1&&c.redeem_by===CYBER_MON_2026.endsAt/1000
}
