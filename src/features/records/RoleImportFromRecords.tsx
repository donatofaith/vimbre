import {useEffect,useMemo,useState} from 'react'
import {supabase} from '../../lib/supabase'
import {Button} from '../../components/ui/Button'
import type {Json} from '../../lib/database.types'
import {obviousSecret} from './role-client-model'
import {makeRoleImportCandidates} from './role-record-import-model'

type ActionRow={id:string;title:string;details:string|null;record_id:string|null;due_date:string|null}
export function RoleImportFromRecords({holder,companyId,existing,save,close}:{holder:string;companyId:string;existing:{title:string}[];save:(value:Json)=>Promise<unknown>;close:()=>void}){
 const [rows,setRows]=useState<ActionRow[]>([]),[selected,setSelected]=useState<string[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[notice,setNotice]=useState('')
 useEffect(()=>{let live=true;setLoading(true);setError('')
   void supabase.from('actions').select('id,title,details,record_id,due_date').eq('company_id',companyId).eq('owner_id',holder).is('deleted_at',null).order('created_at',{ascending:false}).limit(100).then(({data,error})=>{
      if(!live)return
      if(error){setError('Could not load your tasks from Records.');setRows([])}else setRows(Array.isArray(data)?data:[])
      setLoading(false)
   },()=>{if(live){setError('Could not load your tasks from Records.');setLoading(false)}})
   return()=>{live=false}
 },[holder,companyId])
 const candidates=useMemo(()=>makeRoleImportCandidates(rows,existing),[rows,existing])
 async function add(){
   const chosen=candidates.filter(c=>selected.includes(c.id));if(!chosen.length)return
   if(chosen.some(c=>obviousSecret(c.title+' '+c.details))){setError('Remove secrets from the selected tasks before importing.');return}
   setBusy(true);setError('');let completed=0
   try{
      for(const row of chosen){
       await save({id:null,kind:'responsibility',title:row.title,fields:{details:row.details||'Imported from your Records task',recurrence:'As needed'},version:1,include_in_handover:true,is_private:false,do_not_change:false,linked_decision:''})
       completed++
       setSelected(v=>v.filter(id=>id!==row.id))
      }
      setNotice(completed+' responsibilities imported. The original tasks remain in Records.')
      close()
   }catch{setError(completed+' of '+chosen.length+' imported. The rest were not saved. Review before retrying.')}
   finally{setBusy(false)}
 }
 return <section className="rc-import-records">
   <p>Choose tasks to copy into My work. They remain in their original Records, including Unfiled. Nothing is moved or deleted.</p>
   {loading?<p role="status">Loading your Records…</p>:candidates.length===0?<p>No eligible tasks found. Create a task in Records or add a responsibility manually.</p>:<div className="rc-import-rows">{candidates.map(row=><label key={row.id}><input type="checkbox" checked={selected.includes(row.id)} disabled={busy} onChange={e=>setSelected(v=>e.target.checked?[...v,row.id]:v.filter(id=>id!==row.id))}/><span><strong>{row.title}</strong><small>{row.record_id?'From a Record':'Unfiled'}{row.due_date?' · Due '+row.due_date:''}</small></span></label>)}</div>}
   {error&&<p role="alert" className="field-error">{error}</p>}{notice&&<p role="status">{notice}</p>}
   <Button disabled={busy||selected.length===0} onClick={()=>void add()}>{busy?'Importing…':'Import '+selected.length+' into My work'}</Button>
 </section>
}
