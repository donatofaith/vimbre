import {useState} from 'react'
import {runAI} from '../../lib/ai-gateway'
import {supabase} from '../../lib/supabase'
import {parseFilingSuggestions,type FilingCandidate,type FilingSuggestion} from './record-filing-suggestions'

type Item=FilingCandidate & {details?:string;reason?:string}
export function RecordFilingAssistant({items,folderNames,onDone}:{
 companyId:string;ownerId:string;items:Item[];folderNames:string[];onDone:()=>void
}){
 const [suggestions,setSuggestions]=useState<FilingSuggestion[]>([])
 const [names,setNames]=useState<Record<string,string>>({})
 const [selected,setSelected]=useState<Record<string,boolean>>({})
 const [refine,setRefine]=useState('')
 const [loading,setLoading]=useState(false),[saving,setSaving]=useState(false)
 const [error,setError]=useState(''),[message,setMessage]=useState('')
 async function suggest(){
  setLoading(true);setError('');setMessage('');setSuggestions([])
  try{
   const chosen=items.slice(0,50)
   const source=JSON.stringify({items:chosen.map(item=>({id:item.kind+':'+item.id,title:item.title.slice(0,150),details:(item.details||item.reason||'').slice(0,200)})),...(refine.trim()?{grouping_preference:refine.trim().slice(0,300)}:{})})
   const result=await runAI('records_file',source)
   if(!result.ok){setError(result.message);return}
   const parsed=parseFilingSuggestions(result.text,chosen)
   setSuggestions(parsed);setNames({});setSelected({})
   if(!parsed.length)setMessage('No clearly related items were found. You can still create a Record manually.')
  }catch{setError('Could not review the Unfiled items. Try again.')}
  finally{setLoading(false)}
 }
 async function apply(group:FilingSuggestion){
  const name=(names[group.name]??group.name).trim()
  if(name.length<4||name.length>100){setError('Choose a Record name between 4 and 100 characters.');return}
  if(folderNames.some(x=>x.toLowerCase()===name.toLowerCase())){setError('A Record with this name exists. Choose a different name or use Move to Record.');return}
  const approved=group.items.filter(item=>selected[item.kind+':'+item.id]!==false&&items.some(row=>row.id===item.id&&row.kind===item.kind))
  if(approved.length<2){setError('Select at least two currently unfiled items.');return}
  setSaving(true);setError('');setMessage('')
  try{
   // A single security-invoker database transaction prevents orphan Records if an item cannot move.
   const result=await supabase.rpc('file_suggested_record' as never,{p_name:name,p_items:approved.map(({kind,id})=>({kind,id}))} as never)
   if(result.error||!result.data)throw Error('Nothing was moved. Check item ownership, Record name and access, then retry.')
   setSuggestions(current=>current.filter(item=>item!==group))
   setMessage('Record created and '+approved.length+' approved items moved.')
   onDone()
  }catch(e){setError(e instanceof Error?e.message:'The items could not be filed.')}
  finally{setSaving(false)}
 }
 if(items.length<2)return null
 return <section className="wr-ai-file" aria-label="AI filing suggestions">
  <div className="wr-ai-file-heading"><div><h2>Organise Unfiled with AI</h2><p>Review and refine suggestions before anything is saved. Only work you can edit is included.</p></div>
   <button type="button" disabled={loading||saving} onClick={()=>void suggest()}>{loading?'Reviewing…':suggestions.length?'Refine suggestions':'Suggest Records'}</button>
  </div>
  <label className="wr-ai-refine">Refine grouping instructions <span>(optional)</span><input maxLength={300} value={refine} onChange={e=>setRefine(e.target.value)} placeholder="e.g. Group SEO setup separately from website design" aria-label="Refine AI Record suggestions"/></label>
  {error&&<p role="alert" className="field-error">{error}</p>}
  {message&&<p role="status">{message}</p>}
  {suggestions.map((group,index)=>{
   const count=group.items.filter(item=>selected[item.kind+':'+item.id]!==false).length
   return <article key={group.name} className="wr-ai-file-group">
    <label>Suggested Record name<input aria-label={'Record name for suggestion '+(index+1)} value={names[group.name]??group.name} maxLength={100} disabled={saving||loading} onChange={e=>setNames(v=>({...v,[group.name]:e.target.value}))}/></label>
    <p>{group.reason}</p>
    <ul>{group.items.map(item=><li key={item.kind+item.id}><label><input type="checkbox" aria-label={'Include '+item.kind+' '+item.title} checked={selected[item.kind+':'+item.id]!==false} disabled={saving} onChange={e=>setSelected(v=>({...v,[item.kind+':'+item.id]:e.target.checked}))}/><span><strong>{item.kind==='task'?'Task':'Decision'}:</strong> {item.title}</span></label></li>)}</ul>
    <button type="button" disabled={saving||loading||count<2} onClick={()=>void apply(group)}>{saving?'Filing…':'Create Record and move '+count+' selected'}</button>
    <button type="button" disabled={saving} className="wr-ai-dismiss" onClick={()=>setSuggestions(v=>v.filter(x=>x!==group))}>Dismiss</button>
   </article>
  })}
 </section>
}
