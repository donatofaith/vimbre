import {useEffect,useState} from 'react'
import {campaignActive,previewCampaign} from './cyber-campaign'
export function useCyberPreview(){
 const [visible,setVisible]=useState(false)
 useEffect(()=>{
  const check=()=>setVisible((import.meta.env.VITE_CYBER_MONDAY_ENABLED==='true'&&campaignActive())||previewCampaign(window.location.search,window.location.hostname))
  check()
  const id=window.setInterval(check,15000)
  return()=>window.clearInterval(id)
 },[])
 return visible
}
