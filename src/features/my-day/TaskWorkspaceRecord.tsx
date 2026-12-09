import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {supabase} from '../../lib/supabase'
import {useAuth} from '../auth/AuthProvider'
export function TaskWorkspaceRecord({taskId}:{taskId:string}){
 const {company}=useAuth()
 const [folders,setFolders]=useState<{id:string;name:string}[]>([]),[selected,setSelected]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 useEffect(()=>{let live=true;void Promise.all([supabase.from('actions').select('record_id').eq('id',taskId).single(),supabase.from('workspace_records').select('id,name').eq('company_id',company!.id).is('archived_at',null).order('name')]).then(([task,records])=>{if(!live)return;if(task.error||records.error){setError('Could not load Records.');return}setSelected(task.data.record_id??'');setFolders(records.data??[])});return()=>{live=false}},[taskId,company?.id])
 async function change(id:string){setBusy(true);setError('');const result=await supabase.from('actions').update({record_id:id||null}).eq('id',taskId);setBusy(false);if(result.error){setError('Could not update this Record.');return}setSelected(id);window.dispatchEvent(new Event('vimbre:work-changed'))}
 return <div className="task-detail-fact"><span>Workspace Record</span><select aria-label="Workspace Record for task" value={selected} disabled={busy} onChange={e=>void change(e.target.value)}><option value="">Unfiled</option>{folders.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select>{selected&&<Link to={`/app/records/${selected}`}>Open Record</Link>}{error&&<span role="alert">{error}</span>}</div>
}
