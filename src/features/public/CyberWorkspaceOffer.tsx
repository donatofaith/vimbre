import {Link} from 'react-router-dom'
import {useCyberOfferState} from './use-cyber-preview'
import './cyber-monday.css'

/** Give signed-in customers a route back to their offer after authentication. */
export function CyberWorkspaceOffer(){
 const {preview,live,visible}=useCyberOfferState()
 if(!visible)return null
 const simulation=preview&&!live
 return <aside className="cyber-workspace-notice" role="region" aria-label="Cyber Monday offer">
  <div>
   <strong>Cyber Monday{simulation?' · Preview':''}</strong>
   <span>50% off Starter, Growth and Business for the first paid month after a 14-day trial.</span>
   {simulation&&<small>Preview only — discounted checkout opens on 30 November.</small>}
  </div>
  <Link to={simulation?'/?cyber_preview=1#pricing':'/app/billing?view=plans'}>See offer <span aria-hidden="true">→</span></Link>
 </aside>
}
