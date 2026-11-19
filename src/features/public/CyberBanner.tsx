import {useEffect,useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {campaignActive,previewCampaign,CYBER_MONDAY} from './cyber-campaign'

/** A continuous, screen-reader-safe ticker with a fixed, usable CTA and dismiss action. */
export function CyberBanner(){
 const {search}=useLocation()
 const [now,setNow]=useState(Date.now)
 const [preview,setPreview]=useState(false)
 const [dismissed,setDismissed]=useState(false)
 useEffect(()=>{
  const isPreview=previewCampaign(search,window.location.hostname)
  setPreview(isPreview)
  setDismissed(isPreview?false:window.sessionStorage.getItem('vimbre-cyber-monday-dismissed')==='yes')
  const timer=window.setInterval(()=>setNow(Date.now()),15000)
  return()=>window.clearInterval(timer)
 },[search])
 const live=import.meta.env.VITE_CYBER_MONDAY_ENABLED==='true'&&campaignActive(now)
 if((!preview&&!live)||dismissed)return null
 const minutes=Math.max(0,Math.floor((Date.parse(CYBER_MONDAY.endsAt)-now)/60000))
 const destination=preview&&!live?'/?cyber_preview=1#pricing':'/#pricing'
 return <div className="cyber-bar" role="region" aria-label="Cyber Monday announcement" data-preview={preview&&!live}>
  <div className="cyber-bar-inner">
   <span className="cyber-bar-tag">CYBER MONDAY</span>
   <div className="cyber-ticker" role="text" aria-label="Cyber Monday: 50 percent off Starter, Growth and Business. First paid month only. Monday 30 November 2026, London time.">
    <div className="cyber-ticker-track" aria-hidden="true">
     {[0,1].map(copy=><div className="cyber-ticker-set" key={copy}>
       <strong>50% OFF</strong><span className="cyber-ticker-dot">·</span>
       <span>STARTER, GROWTH &amp; BUSINESS</span><span className="cyber-ticker-dot">·</span>
       <span>30 NOV ONLY</span><span className="cyber-ticker-dot">·</span>
       <span>FIRST PAID MONTH</span><span className="cyber-ticker-dot">·</span>
     </div>)}
    </div>
   </div>
   <span className="cyber-bar-time">{live?('Ends in '+Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m'):''}</span>
   <div className="cyber-bar-actions">
    <Link to={destination} className="cyber-bar-link">See offer <span aria-hidden="true">→</span></Link>
    <button className="cyber-bar-dismiss" type="button" aria-label="Dismiss Cyber Monday announcement" onClick={()=>{window.sessionStorage.setItem('vimbre-cyber-monday-dismissed','yes');setDismissed(true)}}>×</button>
   </div>
  </div>
 </div>
}
