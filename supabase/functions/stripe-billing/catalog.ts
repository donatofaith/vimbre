export const STRIPE_ACCOUNT='acct_1UZdw137hPqNQsXz'
export const PORTAL_CONFIGURATION='bpc_1UZdwH37hPqNQsXzMAbHIMfa'
export const TRIAL_DAYS=14
export const plans={
 starter:{name:'Starter',price:'price_1UZdwT37hPqNQsXzKXwxDQvr',amount:2900,yearly:{price:'price_1Ui3Jl37hPqNQsXzcJZ8krXc',amount:34800},seats:10},
 growth:{name:'Growth',price:'price_1UZdwU37hPqNQsXzzeLVv51e',amount:9900,yearly:{price:'price_1Ui3Jy37hPqNQsXzwnNa6mqO',amount:118800},seats:50},
 business:{name:'Business',price:'price_1UZdwY37hPqNQsXzPihmSZKI',amount:24900,yearly:{price:'price_1Ui3K337hPqNQsXz6UULPYTL',amount:298800},seats:250},
} as const
export type Plan=keyof typeof plans
export type BillingInterval='month'|'year'
export function priceFor(plan:(typeof plans)[Plan],interval:BillingInterval){return interval==='year'?plan.yearly:{price:plan.price,amount:plan.amount}}
export function planForPrice(price:string){return(Object.keys(plans) as Plan[]).find(key=>plans[key].price===price||plans[key].yearly.price===price)}
// A company has one trial deadline. Retrying Checkout never extends an existing trial.
export function remainingTrial(trialEndsAt:string,now=Date.now()){
 const end=Math.floor(Date.parse(trialEndsAt)/1000)
 return Number.isFinite(end)&&end>Math.floor(now/1000)+48*3600?end:undefined
}
export function subscriptionAccess(status:string,trialEnd:number|null,periodEnd:number|null,now=Date.now()/1000){
 if(status==='trialing')return trialEnd!==null&&trialEnd>now
 return status==='active'&&periodEnd!==null&&periodEnd>now
}
