import {useState} from 'react'
import {Link} from 'react-router-dom'
import {useCyberOfferState} from './use-cyber-preview'
import './cyber-monday.css'

/** Give signed-in customers a route back to their offer after authentication. */
export function CyberWorkspaceOffer(){
 const {preview,live,visible}=useCyberOfferState()
 const [dismissed,setDismissed]=useState(()=>{if(typeof window==='undefined')return false;try{return window.sessionStorage.getItem('vimbre-cyber-workspace-dismissed')==='yes'}catch{return false}})
 if(!visible||dismissed)return null
 const simulation=preview&&!live
 function dismiss(){try{window.sessionStorage.setItem('vimbre-cyber-workspace-dismissed','yes')}catch{/* Storage unavailable. */}setDismissed(true)}
 return <aside className="cyber-workspace-notice" role="region" aria-label="Cyber Monday offer">
  <div>
   <strong>Cyber Monday{simulation?' · Preview':''}</strong>
   <span>50% off Starter, Growth and Business for the first paid month after a 14-day trial.</span>
   {simulation&&<small>Preview only — discounted checkout opens on 30 November.</small>}
  </div>
  <div className="campaign-workspace-actions"><Link to={simulation?'/?cyber_preview=1#pricing':'/app/billing?view=plans'}>See offer <span aria-hidden="true">→</span></Link><button className="campaign-workspace-dismiss" type="button" aria-label="Dismiss Cyber Monday offer" onClick={dismiss}>×</button></div>
 </aside>
}

