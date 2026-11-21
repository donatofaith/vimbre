import {useEffect,useState} from 'react'
import {useLocation} from 'react-router-dom'
import {browserCyberPreview,campaignActive} from './cyber-campaign'

/** Retain the marketing preview through sign-in and signup on the same preview host. */
export function useCyberOfferState(){
 const {search}=useLocation()
 const [offer,setOffer]=useState({preview:false,live:false})
 useEffect(()=>{
  const update=()=>{
   const preview=browserCyberPreview(search)
   const live=import.meta.env.VITE_CYBER_MONDAY_ENABLED==='true'&&campaignActive()
   setOffer(old=>old.preview===preview&&old.live===live?old:{preview,live})
  }
  update()
  const timer=window.setInterval(update,15000)
  return()=>window.clearInterval(timer)
 },[search])
 return {...offer,visible:offer.preview||offer.live}
}
export function useCyberPreview(){return useCyberOfferState().visible}
