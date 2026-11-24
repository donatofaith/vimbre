import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {BLACK_FRIDAY} from './black-friday-campaign'
import {useCampaignDisplay} from './use-black-friday'
import './black-friday.css'

const message='Black Friday: 50% off Starter, Growth and Business for the first paid month after a 14-day trial. No card required to start. Ends Friday 27 November at 11:59 p.m. UK time.'
const workspaceDismissKey='vimbre-black-friday-workspace-dismissed'

/** Continuous ticker, fixed action and the same reduced-motion behavior as Cyber Monday. */
export function BlackFridayBanner(){
 const [now,setNow]=useState(Date.now)
 const [dismissed,setDismissed]=useState(false)
 const {selected,blackPreview,blackLive}=useCampaignDisplay()
 useEffect(()=>{
  try{setDismissed(window.sessionStorage.getItem('vimbre-black-friday-dismissed')==='yes')}catch{/* Storage unavailable. */}
  const timer=window.setInterval(()=>setNow(Date.now()),15000)
  return()=>window.clearInterval(timer)
 },[])
 if(selected!=='black'||dismissed)return null
 const minutes=Math.max(0,Math.floor((Date.parse(BLACK_FRIDAY.endsAt)-now)/60000))
 return <div className="black-friday-bar" role="region" aria-label="Black Friday announcement">
  <div className="black-friday-bar-inner">
   <span className="black-friday-bar-tag">BLACK FRIDAY</span>
   {blackPreview&&<span className="black-friday-preview">PREVIEW</span>}
   <div className="black-friday-ticker" role="text" aria-label={message}>
    <div className="black-friday-ticker-track" aria-hidden="true">
     {[0,1].map(copy=><div className="black-friday-ticker-set" key={copy}>
      <strong>50% OFF</strong><span className="black-friday-ticker-dot">·</span>
      <span>Starter · Growth · Business</span><span className="black-friday-ticker-dot">·</span>
      <span>14-day trial · No card required</span><span className="black-friday-ticker-dot">·</span>
      <span>Ends 27 NOV · 11:59 P.M. UK</span><span className="black-friday-ticker-dot">·</span>
     </div>)}
    </div>
   </div>
   {blackLive&&<span className="black-friday-bar-time">Ends in {Math.floor(minutes/60)}h {String(minutes%60).padStart(2,'0')}m</span>}
   <Link className="black-friday-bar-link" to={blackPreview?'/?black_friday_preview=1#pricing':'/#pricing'}>See offer <span aria-hidden="true">→</span></Link>
   <button className="black-friday-bar-dismiss" type="button" aria-label="Dismiss Black Friday announcement" onClick={()=>{try{window.sessionStorage.setItem('vimbre-black-friday-dismissed','yes')}catch{/* Storage unavailable. */}setDismissed(true)}}>×</button>
  </div>
 </div>
}
export function BlackFridayWorkspaceOffer(){
 const {selected,blackPreview}=useCampaignDisplay()
 const [dismissed,setDismissed]=useState(()=>{if(typeof window==='undefined')return false;try{return window.sessionStorage.getItem(workspaceDismissKey)==='yes'}catch{return false}})
 if(selected!=='black'||dismissed)return null
 function dismiss(){try{window.sessionStorage.setItem(workspaceDismissKey,'yes')}catch{/* Storage unavailable. */}setDismissed(true)}
 return <aside className="cyber-workspace-notice black-friday-workspace" role="region" aria-label="Black Friday offer">
  <div><strong>Black Friday{blackPreview?' · Preview':''}</strong>
   <span>50% off Starter, Growth and Business for the first paid month after a 14-day trial.</span>
   {blackPreview&&<small>Preview only — no discount is applied at checkout.</small>}
  </div>
  <div className="campaign-workspace-actions">
   <Link to={blackPreview?'/?black_friday_preview=1#pricing':'/app/billing?view=plans'}>See offer <span aria-hidden="true">→</span></Link>
   <button className="campaign-workspace-dismiss" type="button" aria-label="Dismiss Black Friday offer" onClick={dismiss}>×</button>
  </div>
 </aside>
}
