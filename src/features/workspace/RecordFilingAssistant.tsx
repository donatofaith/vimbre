import {useState} from 'react'
import {runAI} from '../../lib/ai-gateway'
import {supabase} from '../../lib/supabase'
import {parseFilingSuggestions,type FilingCandidate,type FilingSuggestion} from './record-filing-suggestions'

type Item=FilingCandidate & {details?:string;reason?:string}
export function RecordFilingAssistant({companyId,ownerId,items,folderNames,onDone}:{
 companyId:string;ownerId:string;items:Item[];folderNames:string[];onDone:()=>void
}){
 const [suggestions,setSuggestions]=useState<FilingSuggestion[]>([])
 const [names,setNames]=useState<Record<number,string>>({})
 const [loading,setLoading]=useState(false),[saving,setSaving]=useState(false)
 const [error,setError]=useState(''),[message,setMessage]=useState('')
 async function suggest(){
  setLoading(true);setError('');setMessage('');setSuggestions([])
  try{
   const selected=items.slice(0,50),source=JSON.stringify({items:selected.map(item=>({id:item.kind+':'+item.id,title:item.title.slice(0,150),details:(item.details||item.reason||'').slice(0,200)}))})
   const result=await runAI('records_file',source)
   if(!result.ok){setError(result.message);return}
   const parsed=parseFilingSuggestions(result.text,selected)
   setSuggestions(parsed);setNames({})
   if(!parsed.length)setMessage('No clear Record groups were found in the items you can file. You can still create one manually.')
  }catch{setError('Could not review the Unfiled items. Try again.')}
  finally{setLoading(false)}
 }
 async function apply(group:FilingSuggestion,index:number){
  const name=(names[index]??group.name).trim()
  if(name.length<4||name.length>100){setError('Choose a Record name between 4 and 100 characters.');return}
  if(folderNames.some(x=>x.toLowerCase()===name.toLowerCase())){setError('A Record with this name exists. Use the Move to Record control to file items there.');return}
  const approved=group.items.filter(item=>items.some(row=>row.id===item.id&&row.kind===item.kind))
  if(approved.length!==group.items.length||approved.length<2){setError('Items have changed. Refresh the suggestions before filing.');return}
  setSaving(true);setError('');setMessage('')
  try{
   const create=await supabase.from('workspace_records').insert({company_id:companyId,created_by:ownerId,name,type:'project',description:'',owner_id:ownerId}).select('id').single()
   if(create.error||!create.data?.id)throw Error('Could not create the Record. Check your access.')
   const recordId=create.data.id
   for(const [kind,table] of [['task','actions'],['decision','decisions']] as const){
    const ids=approved.filter(item=>item.kind===kind).map(item=>item.id)
    if(!ids.length)continue
    const response=await supabase.from(table).update({record_id:recordId}).in('id',ids).eq('company_id',companyId).eq('owner_id',ownerId).is('record_id',null).select('id')
    if(response.error||response.data?.length!==ids.length)throw Error('The Record was created, but some items were not moved. Open the Record and review its contents before retrying.')
   }
   setSuggestions(current=>current.filter(x=>x!==group));setMessage('Record created and selected work filed.');onDone()
  }catch(e){setError(e instanceof Error?e.message:'Could not file these items.')}
  finally{setSaving(false)}
 }
 if(items.length<2)return null
 return <section className="wr-ai-file" aria-label="AI filing suggestions">
  <div className="wr-ai-file-heading"><div><h2>Organise Unfiled with AI</h2><p>Review suggestions before creating or moving anything. Only your editable, unfiled work is considered.</p></div><button type="button" disabled={loading||saving} onClick={()=>void suggest()}>{loading?'Reviewing…':'Suggest Records'}</button></div>
  {error&&<p role="alert" className="field-error">{error}</p>}
  {message&&<p role="status">{message}</p>}
  {suggestions.map((group,index)=><article key={group.name} className="wr-ai-file-group">
   <label>Suggested Record name<input aria-label={'Record name for suggestion '+(index+1)} value={names[index]??group.name} maxLength={100} onChange={e=>setNames(v=>({...v,[index]:e.target.value}))}/></label>
   <p>{group.reason}</p><ul>{group.items.map(item=><li key={item.kind+item.id}><strong>{item.kind==='task'?'Task':'Decision'}:</strong> {item.title}</li>)}</ul>
   <button type="button" disabled={saving||loading} onClick={()=>void apply(group,index)}>{saving?'Filing…':`Create Record and move ${group.items.length} items`}</button>
   <button type="button" disabled={saving} className="wr-ai-dismiss" onClick={()=>setSuggestions(v=>v.filter(x=>x!==group))}>Dismiss</button>
  </article>)}
 </section>
}
