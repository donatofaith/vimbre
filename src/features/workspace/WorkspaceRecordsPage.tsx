import {useEffect, useState, type FormEvent} from 'react'
import {Link, useParams} from 'react-router-dom'
import {useAuth} from '../auth/AuthProvider'
import {supabase} from '../../lib/supabase'
import './workspace-records.css'
import {buildRecordExportHtml} from './record-export'
import {RecordNotes} from './RecordNotes'
import {RecordFilingAssistant} from './RecordFilingAssistant'

type RecordType='client'|'person'|'project'
type Folder={id:string;name:string;type:RecordType;description:string;owner_id:string|null;archived_at:string|null;updated_at:string}
type Work={id:string;title:string;status:string;owner_id:string;created_at:string;due_date?:string|null;completed_at?:string|null;decided_on?:string;reason?:string;decided_by?:string;source_url?:string|null;source_kind?:string|null;capture_id?:string|null;record_id:string|null}
type ContextItem={id:string;record_id:string|null;author_id:string;body:string;source_kind:string;source_url:string|null;is_private:boolean;created_at:string}
const types:RecordType[]=['client','person','project']
const title=(value:string)=>value.charAt(0).toUpperCase()+value.slice(1)
const dateLabel=(value:string|null|undefined)=>value?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(value.slice(0,10)+'T12:00:00Z')):'—'

export function WorkspaceRecordsPage(){
 const {company,profile}=useAuth()
 const {recordId}=useParams()
 const [folders,setFolders]=useState<Folder[]>([]),[tasks,setTasks]=useState<Work[]>([]),[decisions,setDecisions]=useState<Work[]>([]),[contexts,setContexts]=useState<ContextItem[]>([]),[people,setPeople]=useState<{id:string;full_name:string}[]>([])
 const raw=supabase as unknown as {from:(table:string)=>any}
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[editing,setEditing]=useState<Folder|null>(null),[creating,setCreating]=useState(false)
 const [name,setName]=useState(''),[owner,setOwner]=useState(''),[type,setType]=useState<RecordType>('client'),[description,setDescription]=useState(''),[query,setQuery]=useState(''),[kind,setKind]=useState('all'),[view,setView]=useState<'grid'|'list'>('grid'),[showArchived,setShowArchived]=useState(false)
 const [selectedItems,setSelectedItems]=useState<string[]>([]),[bulkTarget,setBulkTarget]=useState('');
 const [tab,setTab]=useState<'tasks'|'decisions'|'context'|'notes'|'summary'>('tasks'),[contextBody,setContextBody]=useState(''),[contextPrivate,setContextPrivate]=useState(false),[status,setStatus]=useState('open'),[itemQuery,setItemQuery]=useState(''),[assignee,setAssignee]=useState('all'),[from,setFrom]=useState(''),[to,setTo]=useState(''),[source,setSource]=useState('all')
 const [refresh,setRefresh]=useState(0)
  useEffect(()=>{if(!notice)return;const timeout=setTimeout(()=>setNotice(''),3200);return()=>clearTimeout(timeout)},[notice])
 useEffect(()=>{let live=true;setLoading(true);setError('')
  void Promise.all([
   supabase.from('workspace_records').select('id,name,type,description,owner_id,archived_at,updated_at').eq('company_id',company!.id).order('updated_at',{ascending:false}),
   supabase.from('actions').select('id,title,status,owner_id,created_at,due_date,completed_at,source_kind,source_url,capture_id,record_id').eq('company_id',company!.id).is('deleted_at',null),
   supabase.from('decisions').select('id,title,status,owner_id,created_at,decided_on,reason,decided_by,source_url,capture_id,record_id').eq('company_id',company!.id).is('deleted_at',null),
   supabase.from('profiles').select('id,full_name').eq('company_id',company!.id),
   raw.from('record_context_items').select('id,record_id,author_id,body,source_kind,source_url,is_private,created_at').eq('company_id',company!.id).order('created_at',{ascending:false})
   ]).then(([r,a,d,p,ctx])=>{if(!live)return;if(r.error||a.error||d.error||p.error||ctx.error||![r.data,a.data,d.data,p.data,ctx.data].every(Array.isArray))setError('Could not load Records. Try again.');else{setFolders((r.data??[]) as Folder[]);setTasks((a.data??[]) as Work[]);setDecisions((d.data??[]) as Work[]);setPeople(p.data??[]);setContexts((ctx.data??[]) as ContextItem[])}setLoading(false)})
  return()=>{live=false}
 },[company?.id,refresh])
 async function copyLink(){try{await navigator.clipboard.writeText(window.location.href);setNotice('Link copied.')}catch{setError('Could not copy the link.')}}
 function exportRecord(){
  if(!recordId || loading || (!folder && recordId!=='unfiled'))return
  setError('')
  const recordName=recordId==='unfiled'?'Unfiled':folder!.name
  const exportedOn=new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(new Date())
  const headings=tab==='summary'?['Field','Value']:tab==='notes'?['Note','Added by','Added on','Visibility']:tab==='tasks'?['Task','Status','Assigned person','Due date','Created','Completed','Source']
   :tab==='decisions'?['Decision','Reason','Who decided','Date','Status','Source']
   :['Context','Added by','Added on','Source','Visibility']
  const rows=tab==='notes'?notesForRecord.map(item=>[item.body,people.find(person=>person.id===item.author_id)?.full_name??'Team member',item.created_at.slice(0,10),item.is_private?'Private':'Shared']):tab==='summary'?[
   ['Client',folder?.name??''],['Description',folder?.description||'Not provided'],
   ['Open tasks',String(tasksForRecord.filter(t=>t.status!=='done').length)],
   ['Decisions',String(decisionsForRecord.length)],['Visible notes',String(notesForRecord.length)],
   ['Record updated',folder?.updated_at.slice(0,10)??'']
  ]:tab==='context'?visibleContexts.map(item=>[
   item.body,people.find(person=>person.id===item.author_id)?.full_name??'Team member',item.created_at.slice(0,10),
   item.source_url??title(item.source_kind),item.is_private?'Private':'Shared'
  ]):tab==='tasks'?shown.map(item=>[
   item.title,item.status,item.owner_id===profile?.id?'Me':people.find(person=>person.id===item.owner_id)?.full_name??'Team member',
   item.due_date,item.created_at.slice(0,10),item.completed_at?.slice(0,10),item.source_url??item.source_kind??(item.capture_id?'Capture':'Manual'),
  ]):shown.map(item=>[
   item.title,item.reason,item.decided_by,item.decided_on,item.status,item.source_url??(item.capture_id?'Capture':'Manual'),
  ])
  // Open synchronously from the click: browsers block delayed pop-ups.
  const printWindow=window.open('','_blank')
  if(!printWindow){setError('Your browser blocked the export window. Allow pop-ups for Vimbre and try again.');return}
  printWindow.opener=null
  printWindow.addEventListener('load',()=>{if(!printWindow.closed){printWindow.focus();printWindow.print()}},{once:true})
  printWindow.document.open()
  printWindow.document.write(buildRecordExportHtml({recordName,tab,exportedOn,headings,rows}))
  printWindow.document.close()
 }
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
 async function bulkMove(){if(!selectedItems.length||!bulkTarget||tab==='context')return;setError('');const result=await supabase.from(tab==='tasks'?'actions':'decisions').update({record_id:bulkTarget}).in('id',selectedItems);if(result.error){setError('Could not move the selected items. Check your access and try again.');return}setSelectedItems([]);setRefresh(n=>n+1)}
 async function addContext(e:FormEvent){e.preventDefault();if(!contextBody.trim())return;setError('');const result=await raw.from('record_context_items').insert({company_id:company!.id,record_id:recordId==='unfiled'?null:recordId,author_id:profile!.id,body:contextBody.trim(),is_private:contextPrivate});if(result.error){setError('Could not add this context note. Check your access and try again.');return}setContextBody('');setContextPrivate(false);setRefresh(n=>n+1)}
 const folder=folders.find(f=>f.id===recordId)
 const tasksForRecord=tasks.filter(t=>recordId==='unfiled'?!t.record_id:t.record_id===recordId)
 const decisionsForRecord=decisions.filter(d=>recordId==='unfiled'?!d.record_id:d.record_id===recordId)
 const notesForRecord=contexts.filter(c=>(recordId==='unfiled'?!c.record_id:c.record_id===recordId)&&c.source_kind==='manual')
 useEffect(()=>{setTab('tasks');setStatus('open');setItemQuery('');setFrom('');setTo('');setSelectedItems([])},[recordId])
 const current=tab==='tasks'?tasks:decisions
 const shown=tab==='context'||tab==='notes'||tab==='summary'?[]:current.filter(item=>(recordId==='unfiled'?!item.record_id:item.record_id===recordId)&&(status==='all'||(tab==='tasks'?status==='open'?item.status!=='done':item.status==='done':item.status===status))&&item.title.toLowerCase().includes(itemQuery.toLowerCase())&&(assignee==='all'||item.owner_id===assignee)&&(!from||item.created_at.slice(0,10)>=from)&&(!to||item.created_at.slice(0,10)<=to)&&(source==='all'||(item.source_kind??(item.capture_id?'capture':'manual'))===source))
 const visibleContexts=contexts.filter(item=>
  (recordId==='unfiled'?!item.record_id:item.record_id===recordId)
  &&item.body.toLowerCase().includes(itemQuery.toLowerCase())
  &&(assignee==='all'||item.author_id===assignee)
  &&(!from||item.created_at.slice(0,10)>=from)
  &&(!to||item.created_at.slice(0,10)<=to)
  &&(source==='all'||item.source_kind===source)
 )
 const available=folders.filter(f=>(showArchived||!f.archived_at)&&(kind==='all'||f.type===kind)&&f.name.toLowerCase().includes(query.toLowerCase()))
 return <div className="wr-page">
  <header className={recordId?"wr-record-heading":"wr-dashboard-heading"}><div>{recordId&&<nav className="wr-breadcrumb" aria-label="Record breadcrumb"><Link to="/app/records">Records</Link><span aria-hidden="true">/</span><span>{recordId==="unfiled"?"Unfiled":folder?.name??"Record"}</span></nav>}<h1 tabIndex={-1}>{recordId?(recordId==="unfiled"?"Unfiled":folder?.name??"Record"):"Records"}</h1></div><div className="wr-compact-actions">{folder&&<button type="button" className="wr-icon-button" aria-label="Rename or edit Record" title="Rename or edit Record" onClick={()=>edit(folder)}>✎</button>}{recordId&&<><button type="button" className="wr-icon-button" aria-label="Export this tab as PDF" title="Export this tab as PDF" onClick={exportRecord}>⇩</button><button type="button" className="wr-icon-button" aria-label="Copy Record link" title="Copy Record link" onClick={()=>void copyLink()}>↗</button></>}{!recordId&&<button type="button" className="wr-new-record-label" onClick={()=>edit()}>+ New record</button>}</div></header>
  {error&&<p className="notice" role="alert">{error}</p>}{notice&&<p className="wr-toast" role="status">{notice}</p>}
  {loading?<p role="status">Loading Records…</p>:recordId?(!folder&&recordId!=='unfiled'?<p>Record not found or unavailable.</p>:<>
   {folder&&<p>{title(folder.type)}{folder.owner_id?' · Owner: '+(people.find(p=>p.id===folder.owner_id)?.full_name??'Team member'):''}{folder.description?' · '+folder.description:''}</p>}
   <div className="wr-controls" role="tablist" aria-label="Record items"><button role="tab" aria-selected={tab==='tasks'} onClick={()=>{setTab('tasks');setStatus('open');setSelectedItems([])}}>Tasks {tasksForRecord.length}</button><button role="tab" aria-selected={tab==='decisions'} onClick={()=>{setTab('decisions');setStatus('all');setSelectedItems([])}}>Decisions {decisionsForRecord.length}</button><button role="tab" aria-selected={tab==='context'} onClick={()=>{setTab('context');setStatus('all');setSelectedItems([])}}>Context {visibleContexts.length}</button><button role="tab" aria-selected={tab==='notes'} onClick={()=>{setTab('notes');setStatus('all');setSelectedItems([])}}>Notes {notesForRecord.length}</button>{folder?.type==='client'&&<button role="tab" aria-selected={tab==='summary'} onClick={()=>{setTab('summary');setSelectedItems([])}}>Client summary</button>}</div>
   {tab!=='notes'&&tab!=='summary'&&<div className="wr-controls"><input aria-label="Search items" placeholder="Search items" value={itemQuery} onChange={e=>setItemQuery(e.target.value)}/><select aria-label={tab==='context'?'Filter author':'Filter assignee'} value={assignee} onChange={e=>setAssignee(e.target.value)}><option value="all">{tab==="context"?"All authors":"All assignees"}</option><option value={profile!.id}>{tab==='context'?'My notes':'My items'}</option></select><label className="wr-date-filter">From<input aria-label="From date" type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="wr-date-filter">To<input aria-label="To date" type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><select aria-label="Filter type / source" value={source} onChange={e=>setSource(e.target.value)}><option value="all">All sources</option><option value="capture">Capture</option><option value="manual">Manual</option><option value="email">Email</option><option value="meeting">Meeting</option></select>{tab==='tasks'&&<label className="wr-show-done"><input type="checkbox" checked={status==='all'} onChange={e=>setStatus(e.target.checked?'all':'open')}/>Show done</label>}{tab==='decisions'&&<select aria-label="Filter status" value={status} onChange={e=>setStatus(e.target.value)}>{['all','live','replaced','reversed'].map(s=><option key={s} value={s}>{title(s)}</option>)}</select>}</div>}
   {recordId==='unfiled'&&<RecordFilingAssistant companyId={company!.id} ownerId={profile!.id} items={[...tasks.filter(t=>!t.record_id&&t.owner_id===profile!.id).map(t=>({kind:'task' as const,id:t.id,title:t.title})),...decisions.filter(d=>!d.record_id&&d.owner_id===profile!.id).map(d=>({kind:'decision' as const,id:d.id,title:d.title,reason:d.reason}))]} folderNames={folders.map(f=>f.name)} onDone={()=>setRefresh(n=>n+1)}/>}
   {recordId==='unfiled'&&selectedItems.length>0&&<div className="wr-controls"><select aria-label="Move selected items to Record" value={bulkTarget} onChange={e=>setBulkTarget(e.target.value)}><option value="">Choose a Record</option>{folders.filter(f=>!f.archived_at).map(f=><option value={f.id} key={f.id}>{f.name}</option>)}</select><button disabled={!bulkTarget} onClick={()=>void bulkMove()}>Move {selectedItems.length} selected</button></div>}
   {tab==='notes'?<RecordNotes recordId={recordId} companyId={company!.id} authorId={profile!.id} notes={contexts} people={people} onSaved={()=>setRefresh(n=>n+1)}/>:tab==='summary'&&folder?.type==='client'?<section className="wr-client-summary" aria-label="Client summary"><h2>Client summary</h2><dl><div><dt>Client</dt><dd>{folder.name}</dd></div><div><dt>Description</dt><dd>{folder.description||'Not provided'}</dd></div><div><dt>Open tasks</dt><dd>{tasksForRecord.filter(t=>t.status!=='done').length}</dd></div><div><dt>Decisions</dt><dd>{decisionsForRecord.length}</dd></div><div><dt>Visible notes</dt><dd>{notesForRecord.length}</dd></div><div><dt>Record updated</dt><dd>{folder.updated_at.slice(0,10)}</dd></div></dl><p className="wr-summary-caption">Summary uses the work you can access in this Record. No AI text has been generated.</p></section>:tab==='context' ? <section className="wr-context"><details className="wr-context-compose"><summary>Add context</summary><form onSubmit={e=>void addContext(e)}><label><span className="sr-only">Context note</span><textarea required maxLength={10000} value={contextBody} onChange={e=>setContextBody(e.target.value)} placeholder="Add a note, summary or conversation extract"/></label><label className="wr-private"><input type="checkbox" checked={contextPrivate} onChange={e=>setContextPrivate(e.target.checked)}/> Private to me and HR</label><button type="submit">Save</button></form></details>{visibleContexts.map(item=><article className="card" key={item.id}><p>{item.body}</p><small>{item.created_at.slice(0,10)} · {people.find(p=>p.id===item.author_id)?.full_name??'Team member'} · {title(item.source_kind)}{item.is_private?' · Private':''}</small>{item.source_url&&<p><a href={item.source_url} target="_blank" rel="noopener noreferrer" title="Open source" aria-label="Open source">↗</a></p>}</article>)}{!visibleContexts.length&&<p>No context has been added yet.</p>}</section> : shown.length ? <div className="wr-table-wrap"><table><thead><tr>{recordId==='unfiled'&&<th><span className="sr-only">Select items</span><input type="checkbox" aria-label="Select all editable items" checked={shown.filter(item=>item.owner_id===profile?.id).length>0&&shown.filter(item=>item.owner_id===profile?.id).every(item=>selectedItems.includes(item.id))} onChange={e=>setSelectedItems(e.target.checked?shown.filter(item=>item.owner_id===profile?.id).map(item=>item.id):[])}/></th>}{(tab==='tasks'?['Task','Status','Assigned person','Due','Completed','Source','Record']:['Decision','Reason','Who decided','Date','Status','Source','Record']).map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{shown.map(item=><tr key={item.id}>{recordId==='unfiled'&&<td><input aria-label={`Select ${item.title}`} type="checkbox" disabled={item.owner_id!==profile?.id} checked={selectedItems.includes(item.id)} onChange={e=>setSelectedItems(v=>e.target.checked?[...v,item.id]:v.filter(id=>id!==item.id))}/></td>}{tab==='tasks'?<><td>{item.title}</td><td><span className="wr-status-badge" data-status={item.status}>{title(item.status)}</span></td><td>{item.owner_id===profile?.id?'Me':people.find(p=>p.id===item.owner_id)?.full_name??'Team member'}</td><td title={'Created '+dateLabel(item.created_at)} className="wr-nowrap">{dateLabel(item.due_date)}</td><td className="wr-nowrap">{dateLabel(item.completed_at)}</td><td>{item.source_url?<a href={item.source_url} target="_blank" rel="noopener noreferrer" title="Open source" aria-label={"Open source for "+item.title}>↗</a>:item.capture_id?<Link to={`/app/capture?capture=${item.capture_id}`} title="Open capture" aria-label={"Open capture for "+item.title}>↗</Link>:'—'}</td></>:<><td>{item.title}</td><td>{item.reason}</td><td>{item.decided_by}</td><td className="wr-nowrap">{dateLabel(item.decided_on)}</td><td><span className="wr-status-badge" data-status={item.status}>{title(item.status)}</span></td><td>{item.source_url?<a href={item.source_url} target="_blank" rel="noopener noreferrer" title="Open source" aria-label={"Open source for "+item.title}>↗</a>:'—'}</td></>}<td><select aria-label={`Record for ${item.title}`} value={item.record_id??''} onChange={e=>void move(item,tab==='tasks'?'actions':'decisions',e.target.value)}><option value="">Unfiled</option>{folders.filter(f=>!f.archived_at).map(f=><option key={f.id} value={f.id}>{f.name} · {title(f.type)}</option>)}</select></td></tr>)}</tbody></table></div> : <p>No {tab} match this filter.</p>}
  </>):<>
   <div className="wr-controls"><input aria-label="Search Records" placeholder="Search Records" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filter type" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">All types</option>{types.map(t=><option value={t} key={t}>{title(t)}</option>)}</select><div className="wr-view-toggle" role="group" aria-label="Record view"><button type="button" aria-label="Grid view" title="Grid view" aria-pressed={view==='grid'} onClick={()=>setView('grid')}>▦</button><button type="button" aria-label="List view" title="List view" aria-pressed={view==='list'} onClick={()=>setView('list')}>☷</button></div><label><input type="checkbox" checked={showArchived} onChange={e=>setShowArchived(e.target.checked)}/> Show archived</label></div>
   <div className={`wr-folders wr-${view}`}><article className="card wr-unfiled"><Link className="wr-unfiled-link" to="/app/records/unfiled"><div><strong><span aria-hidden="true">▤ </span>Unfiled</strong><p className="wr-count-stack"><span>{tasks.filter(t=>!t.record_id).length} tasks</span><span>{decisions.filter(d=>!d.record_id).length} decisions</span></p></div><span>Open Unfiled</span></Link></article>{available.map(f=><article className="card" key={f.id}><Link to={`/app/records/${f.id}`}><strong>{f.name}</strong></Link><p>{title(f.type)}{f.archived_at?' · Archived':''}</p><p>{tasks.filter(t=>t.record_id===f.id&&t.status!=='done').length} open tasks · {decisions.filter(d=>d.record_id===f.id).length} decisions</p><small>Last activity {f.updated_at.slice(0,10)}</small><div className="wr-actions"><button onClick={()=>edit(f)}>Edit</button><button onClick={()=>void changeFolder(f,f.archived_at?'restore':'archive')}>{f.archived_at?'Restore':'Archive'}</button><button onClick={()=>void changeFolder(f,'delete')}>Delete</button></div></article>)}
   </div>{available.length===0&&<div className="wr-empty-create"><p>Create your first Record: a client, person or project.</p><button type="button" onClick={()=>edit()}>New record</button></div>}
  </>}
  {creating&&<div className="wr-backdrop" role="dialog" aria-modal="true" aria-label={editing?'Edit Record':'New Record'} onKeyDown={e=>{if(e.key==='Escape')setCreating(false)}} onMouseDown={e=>{if(e.target===e.currentTarget)setCreating(false)}}><form className="card wr-form" onSubmit={e=>void save(e)}><h2>{editing?'Edit Record':'New Record'}</h2><label>Name<input autoFocus required maxLength={200} value={name} onChange={e=>setName(e.target.value)} placeholder="Client, person or project name"/></label><label>Type<select value={type} onChange={e=>setType(e.target.value as RecordType)}>{types.map(t=><option key={t} value={t}>{title(t)}</option>)}</select></label><label>Owner (optional)<select value={owner} onChange={e=>setOwner(e.target.value)}><option value="">No owner</option>{people.map(person=><option key={person.id} value={person.id}>{person.full_name}</option>)}</select></label><label>Description (optional)<textarea maxLength={5000} value={description} onChange={e=>setDescription(e.target.value)}/></label><div className="wr-actions"><button type="button" onClick={()=>setCreating(false)}>Cancel</button><button type="submit">Save Record</button></div></form></div>}
 </div>
}
