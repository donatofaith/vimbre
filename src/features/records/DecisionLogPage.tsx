import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {supabase} from '../../lib/supabase'
import {useAuth} from '../auth/AuthProvider'
import './decision-log.css'

type Decision={id:string;title:string;reason:string;decided_by:string;decided_on:string;status:string;revisit_on:string|null;source_url:string|null;capture_id:string|null;record_id:string|null;owner_id:string}
type Folder={id:string;name:string}
export function DecisionLogPage(){
 const {company,profile}=useAuth()
 const [rows,setRows]=useState<Decision[]>([]),[folders,setFolders]=useState<Folder[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[revision,setRevision]=useState(0)
 const [query,setQuery]=useState(''),[status,setStatus]=useState('all'),[from,setFrom]=useState(''),[to,setTo]=useState('')
 useEffect(()=>{let live=true;setLoading(true);void Promise.all([
  supabase.from('decisions').select('id,title,reason,decided_by,decided_on,status,revisit_on,source_url,capture_id,record_id,owner_id').eq('company_id',company!.id).is('deleted_at',null).order('decided_on',{ascending:false}).limit(300),
  supabase.from('workspace_records').select('id,name').eq('company_id',company!.id)
 ]).then(([decisions,records])=>{if(!live)return;if(decisions.error||records.error)setError('Could not load decisions. Try again.');else{setRows((decisions.data??[]) as Decision[]);setFolders(records.data??[])}setLoading(false)});return()=>{live=false}},[company?.id,revision])
 async function save(id:string,data:{status?:string;revisit_on?:string|null}){setError('');const result=await supabase.from('decisions').update(data).eq('id',id);if(result.error){setError('Could not save this decision. Check your access and try again.');return}setRevision(n=>n+1)}
 const filtered=rows.filter(d=>(status==='all'||d.status===status)&&(!from||d.decided_on>=from)&&(!to||d.decided_on<=to)&&(`${d.title} ${d.reason} ${d.decided_by}`.toLowerCase().includes(query.toLowerCase())))
 return <section className="dl-page"><header className="vw-page-heading"><div><h1 tabIndex={-1}>Decision log</h1><p>What was decided, why, and when to revisit it.</p></div></header>{error&&<p role="alert" className="notice">{error}</p>}
 <div className="dl-filters"><input aria-label="Search decisions" placeholder="Search decisions" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Decision status" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All statuses</option><option value="live">Live</option><option value="replaced">Replaced</option><option value="reversed">Reversed</option></select><input aria-label="From date" type="date" value={from} onChange={e=>setFrom(e.target.value)}/><input aria-label="To date" type="date" value={to} onChange={e=>setTo(e.target.value)}/></div>
 {loading?<p role="status">Loading decisions…</p>:filtered.length?<div className="dl-table"><table><thead><tr><th>Decision</th><th>Reason</th><th>Who decided</th><th>Date</th><th>Status</th><th>Revisit</th><th>Record</th><th>Source</th></tr></thead><tbody>{filtered.map(d=><tr key={d.id}><td>{d.title}</td><td>{d.reason}</td><td>{d.decided_by}</td><td>{d.decided_on}</td><td><select aria-label={`Status for ${d.title}`} disabled={d.owner_id!==profile?.id} value={d.status} onChange={e=>void save(d.id,{status:e.target.value})}>{['live','replaced','reversed'].map(s=><option key={s} value={s}>{s}</option>)}</select></td><td><input aria-label={`Revisit date for ${d.title}`} type="date" disabled={d.owner_id!==profile?.id} value={d.revisit_on??''} onChange={e=>void save(d.id,{revisit_on:e.target.value||null})}/></td><td>{d.record_id?<Link to={`/app/records/${d.record_id}`}>{folders.find(f=>f.id===d.record_id)?.name??'Record'}</Link>:'Unfiled'}</td><td>{d.source_url?<a href={d.source_url} target="_blank" rel="noopener noreferrer">Open source</a>:d.capture_id?<Link to={`/app/capture?capture=${d.capture_id}`}>Open capture</Link>:<Link to={`/app/role-record?section=decision&record=${d.id}`}>Open decision</Link>}</td></tr>)}</tbody></table></div>:<div className="card"><p>{rows.length?'No decisions match these filters.':'No decisions yet. Decisions you confirm in Capture or add to My role will appear here.'}</p></div>}</section>
}
