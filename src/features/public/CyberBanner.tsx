import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {campaignActive,previewCampaign,CYBER_MONDAY} from './cyber-campaign'
export function CyberBanner(){
 const [now,setNow]=useState(Date.now)
 const [preview,setPreview]=useState(false)
 const [dismissed,setDismissed]=useState(false)
 const [line,setLine]=useState(0)
 useEffect(()=>{
  setPreview(previewCampaign(window.location.search,window.location.hostname))
  setDismissed(window.sessionStorage.getItem('vimbre-cyber-monday-dismissed')==='yes')
  const time=window.setInterval(()=>setNow(Date.now()),1000)
  const copy=window.setInterval(()=>setLine(i=>(i+1)%2),7000)
  return()=>{window.clearInterval(time);window.clearInterval(copy)}
 },[])
 const live=import.meta.env.VITE_CYBER_MONDAY_ENABLED==='true'&&campaignActive(now)
 if((!preview&&!live)||dismissed)return null
 const minutes=Math.max(0,Math.floor((Date.parse(CYBER_MONDAY.endsAt)-now)/60000))
 return <div className="cyber-bar" role="region" aria-label="Cyber Monday offer" data-preview={preview&&!live}>
  <div className="cyber-bar-inner">
   {preview&&!live&&<span className="cyber-preview-tag">Preview only</span>}
   <strong>{line===0?'Cyber Monday · 50% off your first paid month':'14-day free trial · No card required'}</strong>
   <span className="cyber-bar-time">{live?('Ends in '+Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m'):'30 November 2026 · London time'}</span>
   <Link to={preview&&!live?"/cyber-monday?cyber_preview=1":"/cyber-monday"} className="cyber-bar-link">See offer →</Link>
   <button type="button" aria-label="Dismiss Cyber Monday announcement" onClick={()=>{window.sessionStorage.setItem('vimbre-cyber-monday-dismissed','yes');setDismissed(true)}}>×</button>
  </div>
 </div>
}
