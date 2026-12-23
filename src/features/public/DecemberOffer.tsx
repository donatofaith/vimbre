import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {decemberOfferActive} from './december-offer'
import './december-offer.css'

export function DecemberBanner(){
 const [active,setActive]=useState(()=>decemberOfferActive())
 const [dismissed,setDismissed]=useState(()=>{try{return sessionStorage.getItem('vimbre-december-2026-banner')==='yes'}catch{return false}})
 useEffect(()=>{const timer=window.setInterval(()=>setActive(decemberOfferActive()),15000);return()=>window.clearInterval(timer)},[])
 if(!active||dismissed)return null
 return <div className="christmas-bar" role="region" aria-label="Christmas offer announcement">
  <div className="christmas-bar-inner">
   <span className="christmas-tag">CHRISTMAS OFFER</span>
   <div className="christmas-ticker" role="text" aria-label="Christmas offer: 50% off Starter, Growth and Business for the first paid billing period on monthly or yearly billing after a 14-day trial. Offer ends 31 December 2026 at 11:59 p.m. London time.">
    <div className="christmas-ticker-track" aria-hidden="true">{[0,1].map(copy=><div className="christmas-ticker-set" key={copy}>
     <strong>50% OFF</strong><span className="christmas-ticker-dot">✦</span><span>First paid billing period · Monthly and yearly</span><span className="christmas-ticker-dot">✦</span><span>14-day trial · No card required</span><span className="christmas-ticker-dot">✦</span><span>Ends 31 DEC · LONDON TIME</span><span className="christmas-ticker-dot">✦</span>
    </div>)}</div>
   </div>
   <Link className="christmas-link" to="/#pricing">See offer <span aria-hidden="true">→</span></Link>
   <button className="christmas-dismiss" type="button" aria-label="Dismiss Christmas offer announcement" onClick={()=>{try{sessionStorage.setItem('vimbre-december-2026-banner','yes')}catch{/* Storage unavailable. */}setDismissed(true)}}>×</button>
  </div>
 </div>
}

export function DecemberWorkspaceOffer(){
 const [active,setActive]=useState(()=>decemberOfferActive())
 const [dismissed,setDismissed]=useState(()=>{try{return sessionStorage.getItem('vimbre-december-2026-workspace')==='yes'}catch{return false}})
 useEffect(()=>{const timer=window.setInterval(()=>setActive(decemberOfferActive()),15000);return()=>window.clearInterval(timer)},[])
 if(!active||dismissed)return null
 return <aside className="christmas-workspace" role="region" aria-label="Christmas offer">
  <div><strong>Christmas offer</strong><span>50% off Starter, Growth and Business for the first paid billing period on monthly or yearly billing after a 14-day trial. Ends 31 December, London time.</span></div>
  <div className="christmas-actions"><Link to="/app/billing?view=plans">See offer <span aria-hidden="true">→</span></Link><button type="button" aria-label="Dismiss Christmas offer" onClick={()=>{try{sessionStorage.setItem('vimbre-december-2026-workspace','yes')}catch{/* Storage unavailable. */}setDismissed(true)}}>×</button></div>
 </aside>
}
