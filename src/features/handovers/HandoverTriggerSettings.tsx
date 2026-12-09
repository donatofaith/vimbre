import {useCallback,useEffect,useState} from 'react'
import {Button} from '../../components/ui/Button'
import {useAuth} from '../auth/AuthProvider'

type TriggerType='calendar_leave'|'leave_system'|'employment_end'
type NotifyRole='employee'|'manager'|'cover'
type Rule={id:string;company_id:string;trigger_type:TriggerType;notify_roles:NotifyRole[];days_before:number;enabled:boolean}
const choices:{type:TriggerType;label:string;description:string}[]=[
 {type:'calendar_leave',label:'Leave in a connected calendar',description:'Start a draft when a connected calendar marks time away as leave.'},
 {type:'leave_system',label:'Leave booked in a connected leave system',description:'Start a draft when approved leave is received from an integration.'},
 {type:'employment_end',label:'Resignation or end date recorded',description:'Start a draft before an employee’s recorded end date.'},
]
const roles:{id:NotifyRole;label:string}[]=[{id:'employee',label:'Employee'},{id:'manager',label:'Manager'},{id:'cover',label:'Cover person'}]

export function HandoverTriggerSettings(){
 const {company,profile}=useAuth()
 const [rules,setRules]=useState<Rule[]>([]),[error,setError]=useState(''),[message,setMessage]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState('')
 const canManage=profile?.role==='hr_admin'||profile?.role==='manager'
 const request=useCallback(async(method:string,path:string,body?:unknown)=>{
  const {supabase}=await import('../../lib/supabase')
  const {data}=await supabase.auth.getSession()
  if(!data.session)throw Error('Your session expired. Sign in again.')
  const response=await fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/${path}`,{method,headers:{apikey:import.meta.env.VITE_SUPABASE_ANON_KEY,Authorization:`Bearer ${data.session.access_token}`,'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)})
  const text=await response.text()
  if(!response.ok)throw Error(response.status===403?'You do not have permission to change handover triggers.':'Handover triggers could not be saved.')
  return text?JSON.parse(text) as Rule[]:[]
 },[])
 const load=useCallback(async()=>{if(!company)return;setLoading(true);setError('');try{setRules(await request('GET',`handover_trigger_rules?company_id=eq.${encodeURIComponent(company.id)}&select=id,company_id,trigger_type,notify_roles,days_before,enabled&order=trigger_type`))}catch(e){setError((e as Error).message)}finally{setLoading(false)}},[company,request])
 useEffect(()=>{void load()},[load])
 function current(type:TriggerType){return rules.find(rule=>rule.trigger_type===type)}
 async function save(type:TriggerType,patch:Partial<Rule>){
  if(!company||!profile||!canManage)return
  setBusy(type);setError('');setMessage('')
  const old=current(type)
  const next={notify_roles:old?.notify_roles||['employee','manager'] as NotifyRole[],days_before:old?.days_before??7,enabled:old?.enabled??false,...patch}
  try{
   const saved=old
    ?await request('PATCH',`handover_trigger_rules?id=eq.${encodeURIComponent(old.id)}&select=id,company_id,trigger_type,notify_roles,days_before,enabled`,next)
    :await request('POST','handover_trigger_rules?select=id,company_id,trigger_type,notify_roles,days_before,enabled',{company_id:company.id,created_by:profile.id,trigger_type:type,...next})
   setRules(rows=>[...rows.filter(rule=>rule.trigger_type!==type),saved[0]])
   setMessage('Trigger settings saved.')
  }catch(e){setError((e as Error).message)}finally{setBusy('')}
 }
 if(loading)return <section className="card settings-card"><h2>Handover triggers</h2><p role="status">Loading trigger rules…</p></section>
 return <section className="card settings-card"><h2>Handover triggers</h2><p>Choose when Vimbre should prepare a handover draft. Manual start always remains available.</p>
 {error&&<p className="field-error" role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
 <div className="ho-trigger-list">{choices.map(choice=>{const rule=current(choice.type),notify=rule?.notify_roles||['employee','manager'],disabled=!canManage||busy===choice.type;return <article className="ho-trigger-rule" key={choice.type}><div><h3>{choice.label}</h3><p className="ho-subtle">{choice.description}</p></div>
 <label className="ho-choice"><input type="checkbox" checked={rule?.enabled||false} disabled={disabled} onChange={event=>void save(choice.type,{enabled:event.target.checked})}/>On</label>
 <label>How many days before<input type="number" min="0" max="365" disabled={disabled} value={rule?.days_before??7} onChange={event=>{const value=Math.max(0,Math.min(365,Number(event.target.value)||0));setRules(rows=>{if(rule)return rows.map(row=>row.id===rule.id?{...row,days_before:value}:row);return [...rows,{id:'',company_id:company?.id||'',trigger_type:choice.type,notify_roles:['employee','manager'],days_before:value,enabled:false}]})}} onBlur={event=>void save(choice.type,{days_before:Number(event.target.value)})}/></label>
 <fieldset disabled={disabled}><legend>Notify</legend>{roles.map(role=><label className="ho-choice" key={role.id}><input type="checkbox" checked={notify.includes(role.id)} onChange={event=>{const next=event.target.checked?[...notify,role.id]:notify.filter(id=>id!==role.id);if(next.length)void save(choice.type,{notify_roles:next})}}/>{role.label}</label>)}</fieldset>
 {busy===choice.type&&<span role="status">Saving…</span>}</article>})}</div>
 {!canManage&&<p>Your manager or workspace admin manages these rules.</p>}
 </section>
}
