import {useEffect,useState} from 'react'
import {supabase} from '../../lib/supabase'
import {Button} from '../../components/ui/Button'

type Preference='subscribed'|'not_subscribed'|'unsubscribed'
type PreferenceResponse={ok:boolean;code?:string;data?:{email_consent?:Preference}}

export function MarketingEmailPreferences(){
 const [current,setCurrent]=useState<Preference>('not_subscribed')
 const [loaded,setLoaded]=useState(false)
 const [busy,setBusy]=useState(false)
 const [agreed,setAgreed]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 useEffect(()=>{
  let active=true
  async function load(){
   try {
    const {data,error}=await supabase.rpc('console_contact_preferences',{p_action:'read'})
    if(!active)return
    if(error||(data as PreferenceResponse|null)?.ok!==true){setError('Email preferences are temporarily unavailable. Please try again.')}
    else {const value=(data as PreferenceResponse).data?.email_consent;setCurrent(value==='subscribed'?'subscribed':value==='unsubscribed'?'unsubscribed':'not_subscribed')}
   } catch {if(active)setError('Email preferences could not be loaded.')}
   finally {if(active)setLoaded(true)}
  }
  void load()
  return()=>{active=false}
 },[])
 async function change(action:'subscribe'|'unsubscribe'){
  if(busy||(action==='subscribe'&&!agreed))return
  setBusy(true);setError('');setNotice('')
  try {
   const {data,error}=await supabase.rpc('console_contact_preferences',{p_action:action})
   if(error||(data as PreferenceResponse|null)?.ok!==true)throw Error('Preferences were not saved')
   setCurrent(action==='subscribe'?'subscribed':'unsubscribed')
   setAgreed(false)
   setNotice(action==='subscribe'?'You are subscribed to Vimbre product updates.':'You are unsubscribed from Vimbre marketing emails.')
  } catch {setError('Could not update your email preference. Please retry.')}
  finally {setBusy(false)}
 }
 return <section className="card marketing-email-settings" aria-labelledby="marketing-email-title">
  <h2 id="marketing-email-title">Email updates</h2>
  <p>Choose whether to receive occasional Vimbre product news and announcements. Important account and billing emails are separate.</p>
  {!loaded?<p role="status">Loading email preferences…</p>:<>
   <p className="marketing-email-status">Status: <strong>{current==='subscribed'?'Subscribed':current==='unsubscribed'?'Unsubscribed':'Not subscribed'}</strong></p>
   {current!=='subscribed'?<>
    <label className="marketing-email-agreement"><input type="checkbox" checked={agreed} disabled={busy} onChange={event=>setAgreed(event.target.checked)}/><span>Yes, I want to receive Vimbre product news and updates by email. I can unsubscribe at any time.</span></label>
    <Button onClick={()=>void change('subscribe')} disabled={!agreed||busy||Boolean(error)} loading={busy}>Subscribe to updates</Button>
   </>:<Button variant="secondary" onClick={()=>void change('unsubscribe')} disabled={busy} loading={busy}>Unsubscribe from updates</Button>}
  </>}
  {notice&&<p role="status">{notice}</p>}
  {error&&<p role="alert">{error}</p>}
 </section>
}
