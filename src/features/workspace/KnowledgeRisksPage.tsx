import {useEffect,useMemo,useState} from 'react'
import {Link} from 'react-router-dom'
import {useAuth} from '../auth/AuthProvider'
import {supabase} from '../../lib/supabase'
import {deriveKnowledgeRisks,type KnowledgeRisk} from './knowledge-risks-model'
import './knowledge-risks.css'

type Category='all'|KnowledgeRisk['category']
type Priority='all'|KnowledgeRisk['level']

export function KnowledgeRisksPage(){
 const {company,profile}=useAuth()
 const manager=profile?.role==='hr_admin'||profile?.role==='manager'
 const [risks,setRisks]=useState<KnowledgeRisk[]>([])
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[revision,setRevision]=useState(0)
 const [query,setQuery]=useState(''),[category,setCategory]=useState<Category>('all'),[priority,setPriority]=useState<Priority>('all')
 const raw=supabase as unknown as {from:(table:string)=>any}

 useEffect(()=>{
  if(!manager||!company){setLoading(false);return}
  let live=true
  setLoading(true);setError('')
  void Promise.all([
   supabase.from('actions').select('id,title,owner_id,due_date,status').eq('company_id',company.id).is('deleted_at',null).neq('status','done'),
   supabase.from('decisions').select('id,title,reason,revisit_on,status').eq('company_id',company.id).is('deleted_at',null),
   raw.from('work_handovers').select('id,title,starts_on,cover_id,status').eq('company_id',company.id).is('deleted_at',null)
  ]).then(([a,d,h])=>{
   if(!live)return
   if(a.error||d.error||h.error||!Array.isArray(a.data)||!Array.isArray(d.data)||!Array.isArray(h.data)){
    setError('Knowledge risks could not be loaded. Please retry.')
    return
   }
   setRisks(deriveKnowledgeRisks(a.data,d.data,h.data,new Date().toISOString().slice(0,10)))
  }).catch(()=>{if(live)setError('Knowledge risks could not be loaded. Please retry.')})
   .finally(()=>{if(live)setLoading(false)})
  return()=>{live=false}
 },[company?.id,manager,revision])

 const counts=useMemo(()=>({
  high:risks.filter(r=>r.level==='high').length,
  medium:risks.filter(r=>r.level==='medium').length,
  total:risks.length,
 }),[risks])
 const shown=useMemo(()=>risks.filter(r=>
  (category==='all'||r.category===category)
  &&(priority==='all'||r.level===priority)
  &&(r.title+' '+r.detail+' '+r.label).toLowerCase().includes(query.trim().toLowerCase())
 ),[risks,category,priority,query])
 const filtered=Boolean(query.trim()||category!=='all'||priority!=='all')

 if(!manager)return <section className="kr-page"><h1 tabIndex={-1}>Knowledge risks</h1><p>This page is for Managers and HR Admins.</p></section>
 return <section className="kr-page">
  <header className="kr-heading">
   <div><h1 tabIndex={-1}>Knowledge risks</h1><p>Gaps in task ownership, decisions and handovers.</p></div>
   <button className="kr-refresh" type="button" aria-label="Refresh knowledge risks" title="Refresh risks" disabled={loading} onClick={()=>setRevision(n=>n+1)}>↻</button>
  </header>
  {loading?<p role="status">Checking knowledge risks…</p>:error?<div role="alert" className="kr-error"><p>{error}</p><button type="button" onClick={()=>setRevision(n=>n+1)}>Retry</button></div>:<>
   <dl className="kr-summary" aria-label="Knowledge risk summary">
    <div><dt>Total</dt><dd>{counts.total}</dd></div>
    <div><dt>Needs attention</dt><dd>{counts.high}</dd></div>
    <div><dt>To review</dt><dd>{counts.medium}</dd></div>
   </dl>
   {risks.length>0&&<div className="kr-filters">
    <label className="sr-only" htmlFor="kr-search">Search risks</label>
    <input id="kr-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search risks" maxLength={100}/>
    <label className="sr-only" htmlFor="kr-category">Filter risk type</label>
    <select id="kr-category" aria-label="Filter risk type" value={category} onChange={e=>setCategory(e.target.value as Category)}>
     <option value="all">All types</option><option value="tasks">Tasks</option><option value="decisions">Decisions</option><option value="handovers">Handovers</option>
    </select>
    <label className="sr-only" htmlFor="kr-priority">Filter risk level</label>
    <select id="kr-priority" aria-label="Filter risk level" value={priority} onChange={e=>setPriority(e.target.value as Priority)}>
     <option value="all">All levels</option><option value="high">Needs attention</option><option value="medium">To review</option>
    </select>
   </div>}
   {shown.length?<div className="kr-list" aria-live="polite">{shown.map(r=><article className="kr-risk" data-level={r.level} key={r.id}>
    <div><span className="kr-kind">{r.label} · {r.level==='high'?'Needs attention':'Review'}</span><h2>{r.title}</h2><p>{r.detail}</p></div>
    <Link to={r.href} aria-label={`Open ${r.label.toLowerCase()}: ${r.detail}`}>Open</Link>
   </article>)}</div>:filtered?<div className="kr-clear"><p>No risks match these filters.</p><button type="button" onClick={()=>{setQuery('');setCategory('all');setPriority('all')}}>Clear filters</button></div>
    :<div className="kr-clear"><h2>No risks detected</h2><p>Nothing needs attention in the task, decision and handover checks shown here.</p></div>}
  </>}
 </section>
}
