import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {decemberOfferActive} from './december-offer'
import './black-friday.css'
import './cyber-monday.css'

export function DecemberBanner(){
 const [active,setActive]=useState(()=>decemberOfferActive())
 const [dismissed,setDismissed]=useState(()=>{try{return sessionStorage.getItem('vimbre-december-2026-banner')==='yes'}catch{return false}})
 useEffect(()=>{const timer=window.setInterval(()=>setActive(decemberOfferActive()),15000);return()=>window.clearInterval(timer)},[])
 if(!active||dismissed)return null
 return <div className="black-friday-bar" role="region" aria-label="December offer announcement">
  <div className="black-friday-bar-inner">
   <span className="black-friday-bar-tag">DECEMBER OFFER</span>
   <div className="black-friday-ticker" role="text" aria-label="December offer: 50% off Starter, Growth and Business for the first paid month on monthly billing after a 14-day trial. Offer ends 31 December 2026 at 11:59 p.m. London time.">
    <div className="black-friday-ticker-track" aria-hidden="true">{[0,1].map(copy=><div className="black-friday-ticker-set" key={copy}>
     <strong>50% OFF</strong><span className="black-friday-ticker-dot">·</span><span>First paid month · Monthly plans</span><span className="black-friday-ticker-dot">·</span><span>14-day trial · No card required</span><span className="black-friday-ticker-dot">·</span><span>Ends 31 DEC · LONDON TIME</span><span className="black-friday-ticker-dot">·</span>
    </div>)}</div>
   </div>
   <Link className="black-friday-bar-link" to="/#pricing">See offer <span aria-hidden="true">→</span></Link>
   <button className="black-friday-bar-dismiss" type="button" aria-label="Dismiss December offer announcement" onClick={()=>{try{sessionStorage.setItem('vimbre-december-2026-banner','yes')}catch{/* Storage unavailable. */}setDismissed(true)}}>×</button>
  </div>
 </div>
}

export function DecemberWorkspaceOffer(){
 const [active,setActive]=useState(()=>decemberOfferActive())
 const [dismissed,setDismissed]=useState(()=>{try{return sessionStorage.getItem('vimbre-december-2026-workspace')==='yes'}catch{return false}})
 useEffect(()=>{const timer=window.setInterval(()=>setActive(decemberOfferActive()),15000);return()=>window.clearInterval(timer)},[])
 if(!active||dismissed)return null
 return <aside className="cyber-workspace-notice black-friday-workspace" role="region" aria-label="December offer">
  <div><strong>December offer</strong><span>50% off Starter, Growth and Business for the first paid month on monthly billing after a 14-day trial. Ends 31 December, London time.</span></div>
  <div className="campaign-workspace-actions"><Link to="/app/billing?view=plans">See offer <span aria-hidden="true">→</span></Link><button className="campaign-workspace-dismiss" type="button" aria-label="Dismiss December offer" onClick={()=>{try{sessionStorage.setItem('vimbre-december-2026-workspace','yes')}catch{/* Storage unavailable. */}setDismissed(true)}}>×</button></div>
 </aside>
}
