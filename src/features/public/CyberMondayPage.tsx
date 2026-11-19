import {Navigate} from 'react-router-dom'
import {previewCampaign} from './cyber-campaign'

/** Preserve legacy campaign URLs while keeping pricing and checkout in one place. */
export function CyberMondayPage(){
 const preview=typeof window!=='undefined'&&previewCampaign(window.location.search,window.location.hostname)
 return <Navigate replace to={preview?'/?cyber_preview=1#pricing':'/#pricing'}/>
}
