import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {campaignActive,previewCampaign,CYBER_MONDAY} from './cyber-campaign'

/** A continuous, screen-reader-safe ticker with a fixed, usable CTA and dismiss action. */
export function CyberBanner(){
 const [now,setNow]=useState(Date.now)
 const [preview,setPreview]=useState(false)
 const [dismissed,setDismissed]=useState(false)
 useEffect(()=>{
  setPreview(previewCampaign(window.location.search,window.location.hostname))
  setDismissed(window.sessionStorage.getItem('vimbre-cyber-monday-dismissed')==='yes')
  const timer=window.setInterval(()=>setNow(Date.now()),15000)
  return()=>window.clearInterval(timer)
 },[])
 const live=import.meta.env.VITE_CYBER_MONDAY_ENABLED==='true'&&campaignActive(now)
 if((!preview&&!live)||dismissed)return null
 const minutes=Math.max(0,Math.floor((Date.parse(CYBER_MONDAY.endsAt)-now)/60000))
 const destination=preview&&!live?'/?cyber_preview=1#pricing':'/#pricing'
 return <div className="cyber-bar" role="region" aria-label="Cyber Monday announcement" data-preview={preview&&!live}>
  <div className="cyber-bar-inner">
   <span className="cyber-bar-tag">CYBER MONDAY</span>
   {preview&&!live&&<span className="cyber-preview-tag">PREVIEW</span>}
   <div className="cyber-ticker" role="text" aria-label="Cyber Monday: 50% off Starter, Growth and Business for the first paid month. 14-day trial, no card required. Only 30 November 2026, London time.">
    <div className="cyber-ticker-track" aria-hidden="true">
     {[0,1].map(copy=><div className="cyber-ticker-set" key={copy}>
       <strong>50% OFF</strong><span className="cyber-ticker-dot">✦</span>
       <span>Starter · Growth · Business</span><span className="cyber-ticker-dot">✦</span>
       <span>14-day trial · No card required</span><span className="cyber-ticker-dot">✦</span>
       <span>30 NOV 2026 · LONDON TIME</span><span className="cyber-ticker-dot">✦</span>
     </div>)}
    </div>
   </div>
   <span className="cyber-bar-time">{live?('Ends in '+Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m'):''}</span>
   <Link to={destination} className="cyber-bar-link">See offer <span aria-hidden="true">→</span></Link>
   <button className="cyber-bar-dismiss" type="button" aria-label="Dismiss Cyber Monday announcement" onClick={()=>{window.sessionStorage.setItem('vimbre-cyber-monday-dismissed','yes');setDismissed(true)}}>×</button>
  </div>
 </div>
}
