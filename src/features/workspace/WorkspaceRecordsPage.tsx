import {useEffect, useState, type FormEvent} from 'react'
import {Link, useParams} from 'react-router-dom'
import {useAuth} from '../auth/AuthProvider'
import {supabase} from '../../lib/supabase'
import './workspace-records.css'

type RecordType='client'|'person'|'project'
type Folder={id:string;name:string;type:RecordType;description:string;owner_id:string|null;archived_at:string|null;updated_at:string}
type Work={id:string;title:string;status:string;owner_id:string;created_at:string;due_date?:string|null;completed_at?:string|null;decided_on?:string;reason?:string;decided_by?:string;source_url?:string|null;source_kind?:string|null;capture_id?:string|null;record_id:string|null}
const types:RecordType[]=['client','person','project']
const title=(value:string)=>value.charAt(0).toUpperCase()+value.slice(1)

export function WorkspaceRecordsPage(){
 const {company,profile}=useAuth()
 const {recordId}=useParams()
 const [folders,setFolders]=useState<Folder[]>([]),[tasks,setTasks]=useState<Work[]>([]),[decisions,setDecisions]=useState<Work[]>([]),[people,setPeople]=useState<{id:string;full_name:string}[]>([])
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[editing,setEditing]=useState<Folder|null>(null),[creating,setCreating]=useState(false)
 const [name,setName]=useState(''),[owner,setOwner]=useState(''),[type,setType]=useState<RecordType>('client'),[description,setDescription]=useState(''),[query,setQuery]=useState(''),[kind,setKind]=useState('all'),[view,setView]=useState<'grid'|'list'>('grid'),[showArchived,setShowArchived]=useState(false)
 const [tab,setTab]=useState<'tasks'|'decisions'>('tasks'),[status,setStatus]=useState('all'),[itemQuery,setItemQuery]=useState(''),[assignee,setAssignee]=useState('all'),[from,setFrom]=useState(''),[to,setTo]=useState(''),[source,setSource]=useState('all')
 const [refresh,setRefresh]=useState(0)
 useEffect(()=>{let live=true;setLoading(true);setError('')
  void Promise.all([
   supabase.from('workspace_records').select('id,name,type,description,owner_id,archived_at,updated_at').eq('company_id',company!.id).order('updated_at',{ascending:false}),
   supabase.from('actions').select('id,title,status,owner_id,created_at,due_date,completed_at,source_kind,source_url,capture_id,record_id').eq('company_id',company!.id).is('deleted_at',null),
   supabase.from('decisions').select('id,title,status,owner_id,created_at,decided_on,reason,decided_by,source_url,capture_id,record_id').eq('company_id',company!.id).is('deleted_at',null),
   supabase.from('profiles').select('id,full_name').eq('company_id',company!.id)
   ]).then(([r,a,d,p])=>{if(!live)return;if(r.error||a.error||d.error||p.error)setError('Could not load Records. Try again.');else{setFolders((r.data??[]) as Folder[]);setTasks((a.data??[]) as Work[]);setDecisions((d.data??[]) as Work[]);setPeople(p.data??[])}setLoading(false)})
  return()=>{live=false}
 },[company?.id,refresh])
 function edit(folder?:Folder){setEditing(folder??null);setName(folder?.name??'');setType(folder?.type??'client');setDescription(folder?.description??'');setOwner(folder?.owner_id??'');setCreating(true)}
 async function save(e:FormEvent){e.preventDefault();setError('');const values={name:name.trim(),type,description:description.trim(),owner_id:owner||null,updated_at:new Date().toISOString()}
  const result=editing?await supabase.from('workspace_records').update(values).eq('id',editing.id):await supabase.from('workspace_records').insert({...values,company_id:company!.id,created_by:profile!.id})
  if(result.error){setError('Could not save this Record. Check your access and try again.');return}
  setCreating(false);setRefresh(n=>n+1)
 }
 async function changeFolder(folder:Folder,action:'archive'|'restore'|'delete'){if(action==='delete'&&!window.confirm(`Delete ${folder.name}? Its tasks and decisions will move to Unfiled.`))return
  setError('');const result=action==='delete'?await supabase.from('workspace_records').delete().eq('id',folder.id):await supabase.from('workspace_records').update({archived_at:action==='archive'?new Date().toISOString():null}).eq('id',folder.id)
  if(result.error){setError('Could not update this Record. Check your access and try again.');return}setRefresh(n=>n+1)
 }
 async function move(item:Work,table:'actions'|'decisions',target:string){setError('');const result=await supabase.from(table).update({record_id:target||null}).eq('id',item.id);if(result.error){setError('Could not move this item. Check your access and try again.');return}setRefresh(n=>n+1)}
 const folder=folders.find(f=>f.id===recordId)
 const current=tab==='tasks'?tasks:decisions
 const shown=current.filter(item=>(recordId==='unfiled'?!item.record_id:item.record_id===recordId)&&(status==='all'||(tab==='tasks'?status==='open'?item.status!=='done':item.status==='done':item.status===status))&&item.title.toLowerCase().includes(itemQuery.toLowerCase())&&(assignee==='all'||item.owner_id===assignee)&&(!from||item.created_at.slice(0,10)>=from)&&(!to||item.created_at.slice(0,10)<=to)&&(source==='all'||(item.source_kind??(item.capture_id?'capture':'manual'))===source))
 const available=folders.filter(f=>(showArchived||!f.archived_at)&&(kind==='all'||f.type===kind)&&f.name.toLowerCase().includes(query.toLowerCase()))
 return <div className="wr-page">
  <header className="vw-page-heading"><div><h1 tabIndex={-1}>{recordId?(recordId==='unfiled'?'Unfiled':folder?.name??'Record'): 'Records'}</h1><p>{recordId?'Tasks and decisions linked to this Record.':'Clients, people and projects in one place.'}</p></div>{recordId?<Link to="/app/records">All Records</Link>:<button type="button" onClick={()=>edit()}>New Record</button>}</header>
  {error&&<p className="notice" role="alert">{error}</p>}
  {loading?<p role="status">Loading Records…</p>:recordId?(!folder&&recordId!=='unfiled'?<p>Record not found or unavailable.</p>:<>
   {folder&&<p>{title(folder.type)}{folder.owner_id?' · Owner: '+(people.find(p=>p.id===folder.owner_id)?.full_name??'Team member'):''}{folder.description?' · '+folder.description:''}</p>}
   <div className="wr-controls" role="tablist" aria-label="Record items"><button role="tab" aria-selected={tab==='tasks'} onClick={()=>setTab('tasks')}>Tasks</button><button role="tab" aria-selected={tab==='decisions'} onClick={()=>setTab('decisions')}>Decisions</button></div>
   <div className="wr-controls"><input aria-label="Search items" placeholder="Search items" value={itemQuery} onChange={e=>setItemQuery(e.target.value)}/><select aria-label="Filter assignee" value={assignee} onChange={e=>setAssignee(e.target.value)}><option value="all">All people</option><option value={profile!.id}>My items</option></select><input aria-label="From date" type="date" value={from} onChange={e=>setFrom(e.target.value)}/><input aria-label="To date" type="date" value={to} onChange={e=>setTo(e.target.value)}/><select aria-label="Filter source" value={source} onChange={e=>setSource(e.target.value)}><option value="all">All sources</option><option value="capture">Capture</option><option value="manual">Manual</option><option value="email">Email</option><option value="meeting">Meeting</option></select><select aria-label="Filter status" value={status} onChange={e=>setStatus(e.target.value)}>{(tab==='tasks'?['all','open','done']:['all','live','replaced','reversed']).map(s=><option key={s} value={s}>{title(s)}</option>)}</select></div>
   {shown.length?<div className="wr-table-wrap"><table><thead><tr>{(tab==='tasks'?['Task','Status','Assigned person','Due date','Created','Completed','Source','Record']:['Decision','Reason','Who decided','Date','Status','Source','Record']).map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{shown.map(item=><tr key={item.id}>{tab==='tasks'?<><td>{item.title}</td><td>{item.status}</td><td>{item.owner_id===profile?.id?'Me':people.find(p=>p.id===item.owner_id)?.full_name??'Team member'}</td><td>{item.due_date??'—'}</td><td>{item.created_at.slice(0,10)}</td><td>{item.completed_at?.slice(0,10)??'—'}</td><td>{item.source_url?<a href={item.source_url} target="_blank" rel="noopener noreferrer">Open source</a>:item.capture_id?<Link to={`/app/capture?capture=${item.capture_id}`}>Open capture</Link>:'—'}</td></>:<><td>{item.title}</td><td>{item.reason}</td><td>{item.decided_by}</td><td>{item.decided_on}</td><td>{item.status}</td><td>{item.source_url?<a href={item.source_url} target="_blank" rel="noopener noreferrer">Open source</a>:'—'}</td></>}<td><select aria-label={`Record for ${item.title}`} value={item.record_id??''} onChange={e=>void move(item,tab==='tasks'?'actions':'decisions',e.target.value)}><option value="">Unfiled</option>{folders.filter(f=>!f.archived_at).map(f=><option key={f.id} value={f.id}>{f.name} · {title(f.type)}</option>)}</select></td></tr>)}</tbody></table></div>:<p>No {tab} match this filter.</p>}
  </>):<>
   <div className="wr-controls"><input aria-label="Search Records" placeholder="Search Records" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filter type" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">All types</option>{types.map(t=><option value={t} key={t}>{title(t)}</option>)}</select><button type="button" onClick={()=>setView(view==='grid'?'list':'grid')}>{view==='grid'?'List view':'Grid view'}</button><label><input type="checkbox" checked={showArchived} onChange={e=>setShowArchived(e.target.checked)}/> Show archived</label></div>
   {!folders.length?<div className="card"><p>Create your first record for a client, person or project. Tag tasks and decisions to it and everything stays in one place.</p><button onClick={()=>edit()}>Create your first record</button></div>:null}
   <div className={`wr-folders wr-${view}`}>{available.map(f=><article className="card" key={f.id}><Link to={`/app/records/${f.id}`}><strong>{f.name}</strong></Link><p>{title(f.type)}{f.archived_at?' · Archived':''}</p><p>{tasks.filter(t=>t.record_id===f.id&&t.status!=='done').length} open tasks · {decisions.filter(d=>d.record_id===f.id).length} decisions</p><small>Last activity {f.updated_at.slice(0,10)}</small><div className="wr-actions"><button onClick={()=>edit(f)}>Edit</button><button onClick={()=>void changeFolder(f,f.archived_at?'restore':'archive')}>{f.archived_at?'Restore':'Archive'}</button><button onClick={()=>void changeFolder(f,'delete')}>Delete</button></div></article>)}
   <article className="card"><Link to="/app/records/unfiled"><strong>Unfiled</strong></Link><p>{tasks.filter(t=>!t.record_id).length} tasks · {decisions.filter(d=>!d.record_id).length} decisions</p></article></div>
  </>}
  {creating&&<div className="wr-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCreating(false)}}><form className="card wr-form" onSubmit={e=>void save(e)}><h2>{editing?'Edit Record':'New Record'}</h2><label>Name<input required maxLength={200} value={name} onChange={e=>setName(e.target.value)} placeholder="Client, person or project name"/></label><label>Type<select value={type} onChange={e=>setType(e.target.value as RecordType)}>{types.map(t=><option key={t} value={t}>{title(t)}</option>)}</select></label><label>Owner (optional)<select value={owner} onChange={e=>setOwner(e.target.value)}><option value="">No owner</option>{people.map(person=><option key={person.id} value={person.id}>{person.full_name}</option>)}</select></label><label>Description (optional)<textarea maxLength={5000} value={description} onChange={e=>setDescription(e.target.value)}/></label><div className="wr-actions"><button type="button" onClick={()=>setCreating(false)}>Cancel</button><button type="submit">Save Record</button></div></form></div>}
 </div>
}
