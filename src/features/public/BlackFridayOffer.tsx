import {Link} from 'react-router-dom'
import {useCampaignDisplay} from './use-black-friday'
import './black-friday.css'

export function BlackFridayBanner(){
 const {selected,blackPreview}=useCampaignDisplay()
 if(selected!=='black')return null
 return <div className="black-friday-bar" role="region" aria-label="Black Friday announcement">
  <div className="black-friday-bar-inner">
   <strong>BLACK FRIDAY</strong>{blackPreview&&<span className="black-friday-preview">PREVIEW</span>}
   <span>50% off the first paid month · Starter, Growth and Business · 14-day trial, no card required · Ends 27 Nov, 11:59 p.m. UK</span>
   <Link to={blackPreview?'/?black_friday_preview=1#pricing':'/#pricing'}>See offer <span aria-hidden="true">→</span></Link>
  </div>
 </div>
}
export function BlackFridayWorkspaceOffer(){
 const {selected,blackPreview}=useCampaignDisplay()
 if(selected!=='black')return null
 return <aside className="cyber-workspace-notice black-friday-workspace" role="region" aria-label="Black Friday offer">
  <div><strong>Black Friday{blackPreview?' · Preview':''}</strong>
   <span>50% off Starter, Growth and Business for the first paid month after a 14-day trial.</span>
   {blackPreview&&<small>Preview only — no discount is applied at checkout.</small>}
  </div>
  <Link to={blackPreview?'/?black_friday_preview=1#pricing':'/app/billing?view=plans'}>See offer <span aria-hidden="true">→</span></Link>
 </aside>
}
