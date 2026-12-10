import {useEffect,useMemo,useState} from 'react'
import {Link} from 'react-router-dom'
import {useAuth} from '../auth/AuthProvider'
import {supabase} from '../../lib/supabase'
import './knowledge-risks.css'

type Risk={id:string;title:string;detail:string;href:string;level:'high'|'medium'}
export function KnowledgeRisksPage(){
 const {company,profile}=useAuth()
 const [risks,setRisks]=useState<Risk[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('')
 const manager=profile?.role==='hr_admin'||profile?.role==='manager'
 const raw=supabase as unknown as {from:(table:string)=>any}
 useEffect(()=>{if(!manager||!company)return;let live=true;setLoading(true)
  void Promise.all([
   supabase.from('actions').select('id,title,owner_id,due_date,status').eq('company_id',company.id).is('deleted_at',null).neq('status','done'),
   supabase.from('decisions').select('id,title,reason,revisit_on,status').eq('company_id',company.id).is('deleted_at',null),
   raw.from('work_handovers').select('id,title,starts_on,cover_id,status').eq('company_id',company.id).is('deleted_at',null)
  ]).then(([actions,decisions,handovers])=>{
   if(!live)return
   if(actions.error||decisions.error||handovers.error){setError('Knowledge risks could not be loaded.');return}
   const taskRows=(actions.data??[]) as unknown as Array<{id:string;title:string;owner_id:string|null}>
   const decisionRows=(decisions.data??[]) as unknown as Array<{id:string;title:string;reason:string|null;revisit_on:string|null;status:string}>
   const handoverRows=(handovers.data??[]) as unknown as Array<{id:string;title:string;starts_on:string|null;cover_id:string|null;status:string}>
   const today=new Date().toISOString().slice(0,10),found:Risk[]=[]
   for(const task of taskRows){if(!task.owner_id)found.push({id:'task-'+task.id,title:'Open task has no owner',detail:task.title,href:'/app?task='+task.id,level:'high'})}
   for(const decision of decisionRows){if(!String(decision.reason??'').trim())found.push({id:'decision-'+decision.id,title:'Decision has no reason recorded',detail:decision.title,href:'/app/decision-log',level:'medium'});else if(decision.revisit_on&&decision.revisit_on<=today&&decision.status==='live')found.push({id:'revisit-'+decision.id,title:'Decision is due for review',detail:decision.title,href:'/app/decision-log',level:'medium'})}
   for(const handover of handoverRows){if(['draft','pending'].includes(handover.status)&&handover.starts_on&&handover.starts_on<=today)found.push({id:'handover-'+handover.id,title:'Handover is not ready',detail:handover.title,href:'/app/handovers/'+handover.id,level:'high'});else if(['draft','pending'].includes(handover.status)&&!handover.cover_id)found.push({id:'cover-'+handover.id,title:'Handover has no cover person',detail:handover.title,href:'/app/handovers/'+handover.id,level:'medium'})}
   setRisks(found)
  }).catch(()=>setError('Knowledge risks could not be loaded.')).finally(()=>{if(live)setLoading(false)})
  return()=>{live=false}
 },[company?.id,manager])
 const high=useMemo(()=>risks.filter(r=>r.level==='high').length,[risks])
 if(!manager)return <section className="kr-page"><h1 tabIndex={-1}>Knowledge risks</h1><p>This page is for Managers and HR Admins.</p></section>
 return <section className="kr-page"><header className="page-heading"><div><h1 tabIndex={-1}>Knowledge risks</h1><p>Work that could lose context, ownership or continuity.</p></div><span className="kr-count">{high} high priority</span></header>
 {loading?<p role="status">Checking knowledge risks…</p>:error?<p className="notice" role="alert">{error}</p>:risks.length?<div className="kr-list">{risks.map(r=><article className="kr-risk" data-level={r.level} key={r.id}><div><span>{r.level==='high'?'Needs attention':'Review'}</span><h2>{r.title}</h2><p>{r.detail}</p></div><Link to={r.href}>Open</Link></article>)}</div>:<div className="card kr-clear"><h2>No knowledge risks right now</h2><p>Every visible open task has an owner, and live decisions have a reason.</p></div>}
 </section>
}
