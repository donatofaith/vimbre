import {useEffect,useMemo,useRef,useState} from 'react'
import {Link,useLocation,useNavigate} from 'react-router-dom'
import {supabase} from '../../lib/supabase'
import {useAuth} from '../auth/AuthProvider'
import {announcementActionPath,validNoticeId,noticePath} from './announcement-routes'
import './announcement-page.css'
type Notice={id:string;title:string;body:string;link:string;kind:string;created_at:string;read_at:string|null}
type Response={ok?:boolean;data?:{items:Notice[];unread:number}}
const format=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})
export function AnnouncementsPage(){
 const {profile}=useAuth(),location=useLocation(),navigate=useNavigate()
 const [items,setItems]=useState<Notice[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[readError,setReadError]=useState(''),[revision,setRevision]=useState(0)
 const requested=new URLSearchParams(location.search).get('notice')||''
 const chosen=validNoticeId(requested)?requested:''
 const reading=useRef(new Set<string>())
 useEffect(()=>{
  let alive=true;setLoading(true);setError('')
  void Promise.resolve(supabase.rpc('console_customer_notices',{p_action:'list'})).then(({data,error})=>{
   if(!alive)return
   const result=data as Response|null
   if(error||!result?.ok||!Array.isArray(result.data?.items))setError('Updates could not be loaded. Try again.')
   else setItems(result.data.items.filter(n=>n.kind==='broadcast'&&validNoticeId(n.id)))
  }).catch(()=>{if(alive)setError('Updates could not be loaded. Try again.')}).finally(()=>{if(alive)setLoading(false)})
  return()=>{alive=false}
 },[profile?.id,revision])
 const current=useMemo(()=>items.find(n=>n.id===chosen),[items,chosen])
 useEffect(()=>{
  if(!current||current.read_at||reading.current.has(current.id))return
  const id=current.id;reading.current.add(id)
  void Promise.resolve(supabase.rpc('console_customer_notices',{p_action:'read',p_id:id})).then(({data,error})=>{
   if(error||!(data as {ok?:boolean}|null)?.ok)throw Error('read failed')
   setItems(old=>old.map(n=>n.id===id?{...n,read_at:new Date().toISOString()}:n))
   setReadError('')
   window.dispatchEvent(new Event('vimbre:service-notices-changed'))
  }).catch(()=>{reading.current.delete(id);setReadError('Could not mark this message as read. You can still view it.')})
 },[current])
 const action=current?announcementActionPath(current.link):null
 return <section className="announcement-page">
  <header className="announcement-header"><div><p className="announcement-eyebrow">Vimbre messages</p><h1 tabIndex={-1}>Updates from Vimbre</h1><p>Announcements from the Vimbre team, separate from support conversations.</p></div><button className="button button-secondary" disabled={loading} onClick={()=>setRevision(n=>n+1)}>Refresh</button></header>
  {error&&<p role="alert" className="announcement-error">{error}</p>}
  {readError&&<p role="status" className="announcement-error">{readError}</p>}
  <div className="announcement-grid"><aside aria-label="Vimbre announcements" className="announcement-list">
   {loading?<p role="status">Loading updates…</p>:items.length===0?<p>No announcements yet.</p>:items.map(n=><button type="button" key={n.id} className={'announcement-list-row'+(n.id===chosen?' selected':'')} aria-current={n.id===chosen?'true':undefined} onClick={()=>navigate(noticePath(n.id))}><strong>{n.title}</strong>{!n.read_at&&<span className="announcement-unread" aria-label="Unread"/>}<small>{format.format(new Date(n.created_at))}</small><span>{n.body}</span></button>)}
  </aside><main className="announcement-detail">
   {loading?<p>Loading message…</p>:!chosen?<div className="announcement-empty"><h2>Choose an update</h2><p>Select a message to read it here.</p></div>:!current?<div className="announcement-empty"><h2>Message unavailable</h2><p>This message may have expired or may no longer be available to your workspace.</p><Link to="/app/updates">All updates</Link></div>:<article>
    <p className="announcement-eyebrow">From Vimbre</p><h2>{current.title}</h2><time dateTime={current.created_at}>{format.format(new Date(current.created_at))}</time><div className="announcement-body">{current.body}</div>
    <div className="announcement-actions">{action&&<Link className="button button-primary" to={action}>Open related page</Link>}<Link className="button button-secondary" to="/app/help">Contact support</Link></div>
   </article>}
  </main></div>
 </section>
}
