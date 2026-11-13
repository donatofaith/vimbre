import {useEffect,useState} from 'react'
import {supabase} from '../../lib/supabase'
import {Button} from '../../components/ui/Button'
import './email-preferences.css'

type Reply={ok:boolean;data?:{email_consent:'subscribed'|'not_subscribed'|'unsubscribed'};code?:string}
const invoke=async(action:'read'|'subscribe'|'unsubscribe'):Promise<Reply>=>{
 const {data,error}=await supabase.rpc('console_contact_preferences' as never,{p_action:action} as never)
 if(error)return {ok:false,code:'unavailable'}
 return data as Reply
}
export function MarketingEmailPreferences(){
 const [consent,setConsent]=useState<string|null>(null),[loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 useEffect(()=>{
  let active=true
  void invoke('read').then(r=>{
   if(!active)return
   if(r.ok)setConsent(r.data?.email_consent??'not_subscribed')
   else setError('Email preferences could not be loaded. Try again later.')
   setLoading(false)
  }).catch(()=>{if(active){setError('Email preferences could not be loaded.');setLoading(false)}})
  return()=>{active=false}
 },[])
 async function choose(next:'subscribe'|'unsubscribe'){
  setBusy(true);setError('');setNotice('')
  try{
   const result=await invoke(next)
   if(!result.ok)throw Error('Could not save email preferences.')
   setConsent(result.data?.email_consent??(next==='subscribe'?'subscribed':'unsubscribed'))
   setNotice(next==='subscribe'?'You are subscribed to Vimbre product emails.':'You have unsubscribed from Vimbre product emails.')
  }catch{setError('Your email preference could not be saved. Please try again.')}
  finally{setBusy(false)}
 }
 return <section className="card marketing-email-preferences" aria-labelledby="email-preferences-title">
  <h2 id="email-preferences-title">Product emails</h2>
  <p>Choose whether Vimbre can email you product news and updates. This does not affect important account or service emails.</p>
  {loading?<p role="status">Loading email preferences…</p>:<>
   {error&&<p role="alert" className="field-error">{error}</p>}
   <p><strong>Email updates:</strong> {consent==='subscribed'?'Subscribed':consent==='unsubscribed'?'Unsubscribed':'Not subscribed'}</p>
   {consent==='subscribed'
    ?<Button variant="secondary" disabled={busy} onClick={()=>void choose('unsubscribe')}>{busy?'Saving…':'Unsubscribe'}</Button>
    :<Button variant="secondary" disabled={busy} onClick={()=>void choose('subscribe')}>{busy?'Saving…':'Subscribe to product emails'}</Button>}
   {notice&&<p role="status">{notice}</p>}
  </>}
 </section>
}
