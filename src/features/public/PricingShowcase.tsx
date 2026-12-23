import {useState} from 'react'
import {Link} from 'react-router-dom'
import {plans} from './landing-content'
import {DECEMBER_OFFER,decemberOfferActive} from './december-offer'
import {signupUrl,trackMarketing} from './marketing-analytics'
import './pricing-showcase.css'

// The selected interval is carried through signup into the secured Stripe checkout.
export type BillingInterval='month'|'year'

const wholePounds=(amount:number)=>new Intl.NumberFormat('en-GB',{
 style:'currency',currency:'GBP',maximumFractionDigits:0
}).format(amount)

function PlanIcon({plan}:{plan:string}){
 const common={viewBox:'0 0 72 72',fill:'none','aria-hidden':true} as const
 if(plan==='free')return <svg {...common}><path d="M36 53V29" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/><path d="M36 38C23 38 17 29 19 18c12-1 18 7 17 20Z" fill="#78b8ff"/><path d="M36 31c0-11 7-18 19-18 1 11-7 19-19 18Z" fill="#2f80ed"/><path d="M18 51h36l-4 12H22l-4-12Z" fill="#fff" stroke="currentColor" strokeWidth="3"/></svg>
 if(plan==='starter')return <svg {...common}><path d="M63 11 9 35l27 7 11 21 16-52Z" fill="#9fd8ff"/><path d="m36 42 27-31-16 52-7-17-4-4Z" fill="#2f80ed"/><path d="m36 42 8-5 19-26" stroke="#fff" strokeWidth="3" strokeLinecap="round"/></svg>
 if(plan==='growth')return <svg {...common}><rect x="8" y="45" width="14" height="19" rx="4" fill="#fff"/><rect x="29" y="32" width="14" height="32" rx="4" fill="#9fd8ff"/><rect x="50" y="18" width="14" height="46" rx="4" fill="#2f80ed"/><path d="m8 34 20-15 12 8L62 8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg>
 return <svg {...common}><path d="M18 17h36v47H18V17Z" fill="#fff" stroke="currentColor" strokeWidth="3"/><path d="M27 9h18v10H27V9Z" fill="#2f80ed"/><path d="M26 28h7v7h-7v-7Zm13 0h7v7h-7v-7ZM26 41h7v7h-7v-7Zm13 0h7v7h-7v-7ZM32 53h8v11h-8V53Z" fill="#78b8ff"/></svg>
}

export function PricingShowcase({authenticated=false}:{authenticated?:boolean}){
 const [interval,setInterval]=useState<BillingInterval>('month')
 const paidPlans=plans.filter(plan=>plan.name!=='Enterprise')
 const destination=(plan:string,amount:number|null)=>{
  const key=plan.toLowerCase()
  if(amount===0)return authenticated?'/app/billing?view=plans':signupUrl()
  const query='?plan='+key+'&interval='+interval
  return authenticated?'/app/billing'+query:signupUrl(query)
 }
 return <div className="vp-showcase">
  <div className="vp-switch" role="radiogroup" aria-label="Billing period" data-interval={interval}>
   <span aria-hidden="true"/>
   <button type="button" role="radio" aria-checked={interval==='month'} onClick={()=>setInterval('month')}>Monthly</button>
   <button type="button" role="radio" aria-checked={interval==='year'} onClick={()=>setInterval('year')}>Yearly</button>
  </div>
  <p className="vp-billing-note" aria-live="polite">{interval==='year'?'Billed once a year':' '}</p>
  {decemberOfferActive() && <p className="vp-offer-note">50% off your first paid billing period on monthly and yearly plans, after your 14-day free trial. Ends 31 December. <a href="#plan-starter">See the offer</a></p>}
  <div className="vp-plans">
   {paidPlans.map(plan=>{
    const key=plan.name.toLowerCase()
    const yearly=(plan.amount??0)*12
    const amount=interval==='year'?yearly:plan.amount
    const eligible=plan.amount!==null&&decemberOfferActive()&&DECEMBER_OFFER.eligiblePlans.includes(key as typeof DECEMBER_OFFER.eligiblePlans[number])
    const shown=eligible&&plan.amount!==null?amount!/2:amount
    return <article className="vp-plan" data-popular={plan.name==='Starter'} id={'plan-'+key} key={plan.name}>
     {plan.name==='Starter'&&<span className="vp-popular">Most popular</span>}
     <span className="vp-icon"><PlanIcon plan={key}/></span>
     <h3>{plan.name}</h3>
     <div className="vp-price">
      {eligible&&plan.amount!==null&&<del>{wholePounds(amount!)}</del>}
      <strong>{shown===null?'Custom':eligible&&shown%1!==0?'£'+shown.toFixed(2):wholePounds(shown)}</strong>
      <span>{interval==='year'?'per year':'per month'}</span>
     </div>
     {eligible&&<span className="vp-seasonal-badge" aria-label="Christmas offer"><span aria-hidden="true">🎁</span><span>Christmas Offer · 50% off</span></span>}
     {!eligible&&interval==='year'&&plan.amount!==0&&<p className="vp-price-detail">£{plan.amount} a month, billed yearly</p>}
     {plan.amount!==null&&plan.amount>0&&<span className="vp-trial">14 days free · No card required</span>}
     <div className="vp-divider"/>
     <ul><li key="size">{plan.size}</li>{plan.items.map(item=><li key={item}>{item}</li>)}</ul>
     <Link className="vp-cta" to={destination(plan.name,plan.amount)} onClick={()=>trackMarketing('cta_click',{location:'pricing'})}>{authenticated?'View plan':plan.amount===0?'Start free':'Start 14 day trial'}</Link>
    </article>
   })}
  </div>
  <div className="vp-enterprise">
   <span className="vp-icon"><PlanIcon plan="business"/></span>
   <div><h3>More than 250 people?</h3><p>Let’s find the right setup for your team.</p></div>
   <a className="vp-cta" href="mailto:hello@vimbre.com?subject=Vimbre%20Enterprise">Talk to our team</a>
  </div>
 </div>
}
