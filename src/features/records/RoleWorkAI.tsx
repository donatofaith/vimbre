import {useEffect,useState} from 'react'
import {supabase} from '../../lib/supabase'
import {runAI} from '../../lib/ai-gateway'
import {Button} from '../../components/ui/Button'
import {parseStructured} from '../ai/structured-output'
import {AllowanceLine} from '../my-day/AllowanceLine'
import {obviousSecret} from './role-client-model'
import type {Json} from '../../lib/database.types'
import './role-work-ai.css'
type Suggestion={key:string;title:string;details:string;recurrence:string;selected:boolean}
export function RoleWorkAI({title,holder,companyId,existing,save}:{title:string;holder:string;companyId:string;existing:{title:string;details?:string}[];save:(value:Json)=>Promise<unknown>;close:()=>void}){
 const [roleTitle,setRoleTitle]=useState(title),[description,setDescription]=useState(''),[rows,setRows]=useState<Suggestion[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[includeOwnSources,setIncludeOwnSources]=useState(false)
 useEffect(()=>{let live=true;void supabase.from('profiles').select('role_description').eq('id',holder).single().then(({data})=>{if(live&&data?.role_description)setDescription(data.role_description)});return()=>{live=false}},[holder])
 async function suggest(){
 if(!roleTitle.trim())return
 setBusy(true);setError('');setNotice('')
 try{
  let ownedWork:{tasks:{title:string;details:string}[];decisions:{title:string;reason:string}[];captures:{title:string;excerpt:string}[]}|undefined
  if(includeOwnSources){
   if(!companyId)throw Error('Workspace unavailable. Reload before using your work sources.')
   const [tasks,decisions,captures]=await Promise.all([
    supabase.from('actions').select('title,details').eq('owner_id',holder).eq('company_id',companyId).is('deleted_at',null).order('created_at',{ascending:false}).limit(15),
    supabase.from('decisions').select('title,reason').eq('owner_id',holder).eq('company_id',companyId).is('deleted_at',null).order('created_at',{ascending:false}).limit(12),
    supabase.from('captures').select('title,source_text').eq('owner_id',holder).eq('company_id',companyId).is('deleted_at',null).order('created_at',{ascending:false}).limit(8)
   ])
   if(tasks.error||decisions.error||captures.error)throw Error('Could not safely load your captures, decisions and tasks.')
   ownedWork={
    tasks:(tasks.data??[]).filter(r=>!obviousSecret((r.title??'')+' '+(r.details??''))).map(r=>({title:String(r.title).slice(0,150),details:String(r.details??'').slice(0,240)})),
    decisions:(decisions.data??[]).filter(r=>!obviousSecret((r.title??'')+' '+(r.reason??''))).map(r=>({title:String(r.title).slice(0,150),reason:String(r.reason??'').slice(0,260)})),
    captures:(captures.data??[]).filter(r=>!obviousSecret((r.title??'')+' '+(r.source_text??'').slice(0,300))).map(r=>({title:String(r.title).slice(0,150),excerpt:String(r.source_text??'').slice(0,300)}))
   }
  }
  const source=JSON.stringify({role_title:roleTitle.trim(),job_description:description.trim(),existing_work:existing.map(r=>({title:r.title,details:r.details??''})),...(ownedWork?{owned_work_sources:ownedWork}:{})})
  if(obviousSecret(source))throw Error('Remove passwords, API keys and card numbers before continuing.')
  const result=await runAI('role_responsibility',source)
  if(!result.ok)throw Error(result.message)
  const known=new Set(existing.map(r=>r.title.trim().toLowerCase()))
  const items=parseStructured(result.text,'responsibility').filter(r=>{const key=r.title.trim().toLowerCase();if(!key||known.has(key)||obviousSecret(r.title+' '+r.details))return false;known.add(key);return true})
  setRows(items.map(r=>({key:crypto.randomUUID(),title:r.title,details:r.details,recurrence:r.recurrence,selected:true})))
  if(!items.length)setNotice('No additional work suggested. You can add work manually.')
 }catch(e){setError(e instanceof Error?e.message:'Could not draft your role. Try again.')}
 finally{setBusy(false)}
}
async function add(){setBusy(true);setError('');try{for(const row of rows.filter(r=>r.selected)){if(!row.title.trim())throw Error('Give each selected item a title.');if(obviousSecret(row.title+' '+row.details))throw Error('Remove secrets before saving responsibilities.');await save({id:null,kind:'responsibility',title:row.title.trim(),fields:{details:row.details,recurrence:row.recurrence},version:1,include_in_handover:true,is_private:false,do_not_change:false,linked_decision:''});setRows(old=>old.filter(r=>r.key!==row.key))}setNotice('Selected work added.')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 function edit(key:string,patch:Partial<Suggestion>){setRows(old=>old.map(r=>r.key===key?{...r,...patch}:r))}
 const selected=rows.filter(r=>r.selected)
 return <section className="role-work-ai"><h2>Draft my role with Vimbre AI</h2><p>Review suggested responsibilities before adding them to My work. Nothing is saved automatically.</p><label className="field">Role title<input required value={roleTitle}maxLength={200}onChange={e=>setRoleTitle(e.target.value)}disabled={busy}/></label><label className="field">Job description or notes<textarea value={description}rows={4}maxLength={10000}onChange={e=>setDescription(e.target.value)}placeholder="Add the work your company expects from this role."disabled={busy}/></label><label className="checkbox-line"><input type="checkbox" checked={includeOwnSources} disabled={busy} onChange={e=>setIncludeOwnSources(e.target.checked)}/>Use excerpts from my recent captures, decisions and tasks to draft more accurate responsibilities.</label><p className="field-hint">Optional. Only your accessible work is included, with short excerpts; possible secrets are excluded.</p><AllowanceLine/><Button disabled={busy||!roleTitle.trim()}onClick={()=>void suggest()}>{busy?'Working…':rows.length?'Suggest again':'Suggest work'}</Button>{rows.length>0&&<><p>Suggestions may include typical duties for this role. Keep the ones that match your work.</p><label className="checkbox-line"><input type="checkbox"checked={selected.length===rows.length}onChange={e=>setRows(old=>old.map(r=>({...r,selected:e.target.checked})))}disabled={busy}/>Select all</label><div className="role-work-ai-list">{rows.map((r,i)=><article key={r.key}><label className="checkbox-line"><input type="checkbox"checked={r.selected}onChange={e=>edit(r.key,{selected:e.target.checked})}disabled={busy}/>Add this work</label><label className="field">Title<input aria-label={`Suggested work ${i+1}`}value={r.title}maxLength={200}onChange={e=>edit(r.key,{title:e.target.value})}disabled={busy}/></label><label className="field">What it involves<textarea value={r.details}maxLength={5000}rows={3}onChange={e=>edit(r.key,{details:e.target.value})}disabled={busy}/></label><label className="field">How often<select value={r.recurrence}onChange={e=>edit(r.key,{recurrence:e.target.value})}disabled={busy}>{['Daily','Weekly','Monthly','Quarterly','As needed'].map(v=><option key={v}>{v}</option>)}</select></label><Button variant="secondary"disabled={busy}onClick={()=>setRows(old=>old.filter(v=>v.key!==r.key))}>Reject</Button></article>)}</div></>}{error&&<p role="alert"className="field-error">{error}</p>}{notice&&<p role="status">{notice}</p>}<div className="form-actions">{rows.length>0&&<Button disabled={busy||!selected.length||selected.some(r=>!r.title.trim())}onClick={()=>void add()}>Add selected work{selected.length?` (${selected.length})`:''}</Button>}</div></section>
}
