import {Link} from 'react-router-dom'
import {PublicFrame} from './PublicFrame'
import {useAuth} from '../auth/AuthProvider'
import {plans} from './landing-content'
import {CYBER_MONDAY,campaignActive,previewCampaign,discountable,discountedPrice,pounds} from './cyber-campaign'
import {signupUrl} from './marketing-analytics'
import './cyber-monday.css'
export function CyberMondayPage(){
 const {session,loading}=useAuth()
 const preview=typeof window!=='undefined'&&previewCampaign(window.location.search,window.location.hostname)
 const live=import.meta.env.VITE_CYBER_MONDAY_ENABLED==='true'&&campaignActive()
 const status=live?'Offer is live':preview?'Campaign preview':Date.now()<Date.parse(CYBER_MONDAY.startsAt)?'Offer begins 30 November 2026':'Offer has ended'
 return <PublicFrame authenticated={Boolean(session)} loading={loading}>
  <section className="cyber-page"><div className="cyber-page-inner">
   <p className="cyber-eyebrow">Vimbre · Cyber Monday 2026</p>
   <h1>50% off your first paid month.</h1>
   <p className="cyber-intro">One day only: Monday 30 November, 00:00–23:59 GMT (Europe/London). Starter, Growth and Business qualify. Your 14-day no-card trial remains unchanged.</p>
   <p className="cyber-status">{status}{preview&&!live?' · Checkout discount not activated in preview.':''}</p>
   {(preview||live)&&<div className="cyber-cards">
    {plans.filter(p=>p.amount!==null&&p.amount>0&&discountable(p.name)).map(plan=><article className="cyber-card" key={plan.name}>
     <span className="cyber-tag">50% off first paid month</span>
     <h2>{plan.name}</h2>
     <p className="cyber-price">{pounds(discountedPrice(plan.amount!))} <small>first paid month</small></p>
     <p>Then {pounds(plan.amount!)} / month</p><p>{plan.size}</p>
     <Link to={session?'/app/billing?plan='+plan.name.toLowerCase():signupUrl('?plan='+plan.name.toLowerCase())}>{session?'View plan':'Start 14-day trial'}</Link>
    </article>)}
   </div>}
   {!preview&&!live&&<p className="cyber-public-closed"><Link to="/pricing">See current plans →</Link></p>}
   <section className="cyber-terms"><h2>How it works</h2>
    <p>Claim an eligible paid plan only during 30 November 2026, London time. The discount is reserved for the first paid monthly invoice after your existing 14-day trial; renewals return to the standard plan price.</p>
    <p>Starting a trial never requires a payment card. If no card is added by its end, the trial ends without a charge. The Free plan, Enterprise and existing subscriptions are not discounted.</p>
    {preview&&!live&&<p className="cyber-warning">This is a presentation preview. Stripe discounts are not enabled and no real payments are changed.</p>}
   </section>
  </div></section>
 </PublicFrame>
}
