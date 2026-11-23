import {useEffect,useState} from 'react'
import {useLocation} from 'react-router-dom'
import {blackFridayActive,blackFridayPreview} from './black-friday-campaign'
import {useCyberOfferState} from './use-cyber-preview'
import {selectCampaign} from './black-friday-campaign'

/** Marketing preview changes only display; the billing server ignores this flag. */
export function useCampaignDisplay(){
 const {search}=useLocation()
 const cyber=useCyberOfferState()
 const [black,setBlack]=useState({preview:false,live:false})
 useEffect(()=>{
  const update=()=>setBlack({
   preview:typeof window!=='undefined'&&blackFridayPreview(search,window.location.hostname),
   live:import.meta.env.VITE_BLACK_FRIDAY_ENABLED==='true'&&blackFridayActive()
  })
  update()
  const timer=window.setInterval(update,15000)
  return()=>window.clearInterval(timer)
 },[search])
 const selected=selectCampaign({blackLive:black.live,blackPreview:black.preview,cyberLive:cyber.live,cyberPreview:cyber.preview})
 return {selected,blackPreview:black.preview&&selected==='black'&&!black.live,blackLive:black.live&&selected==='black',cyber}
}
