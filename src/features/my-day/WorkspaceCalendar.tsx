import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {supabase} from '../../lib/supabase'
import type {Json} from '../../lib/database.types'
import {Button} from '../../components/ui/Button'
import {useAuth} from '../auth/AuthProvider'
import {calendarDay,calendarMonthDays,calendarMonthRange,calendarTime,calendarDateTime} from './calendar-utils'
import type {CalendarData,CalendarEvent,CalendarPerson,CalendarDecision} from './calendar-utils'
import {CalendarSyncPanel} from './CalendarSyncPanel'
import './calendar.css'

type EventForm={id:string|null;title:string;kind:'meeting'|'followup';details:string;start:string;end:string;reminder:string;attendees:string[];decision:string}
const todayKey=()=>{const now=new Date();return now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0')}
const localInput=(date:Date)=>String(date.getFullYear())+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')+'T'+String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0')
function makeForm(day?:string):EventForm{
  const now=new Date(),start=new Date((day??todayKey())+'T09:00:00')
  if(!day && now.getHours()>=9){start.setHours(now.getHours()+1,0,0,0)}
  const end=new Date(start.getTime()+60*60*1000)
  return {id:null,title:'',kind:'meeting',details:'',start:localInput(start),end:localInput(end),reminder:'15',attendees:[],decision:''}
}
async function calendarCall<T>(operation:string,id:string|null=null,data:Record<string,unknown>={}):Promise<T>{
  const result=await supabase.rpc('calendar_workspace',{p_operation:operation,p_event:id,p_data:data as Json})
  if(result.error)throw result.error
  return result.data as T
}
function CalendarEntry({kind,title,children}:{kind:string;title:string;children:React.ReactNode}){
  return <span className={'wc-entry wc-entry-'+kind} title={title}>{children}</span>
}
export function WorkspaceCalendar(){
   const {company}=useAuth()
  const [params,setParams]=useSearchParams()
  const initial=params.get('date')
  const initialDate=initial&&/^\d{4}-\d{2}-\d{2}$/.test(initial)?initial:todayKey()
  const [month,setMonth]=useState(()=>new Date(initialDate+'T12:00:00'))
  const [selected,setSelected]=useState(initialDate)
  const [data,setData]=useState<CalendarData|null>(null)
  const [busy,setBusy]=useState(false),[saving,setSaving]=useState(false)
  const [error,setError]=useState(''),[notice,setNotice]=useState('')
  const [retry,setRetry]=useState(0)
  const [form,setForm]=useState<EventForm|null>(null)
  const [people,setPeople]=useState<CalendarPerson[]>([])
  const [decisions,setDecisions]=useState<CalendarDecision[]>([])
  const [active,setActive]=useState<CalendarEvent|null>(null)
  const leaveDraftCheck=useRef(false)
  const [showTasks,setShowTasks]=useState(true)
  const [showHandovers,setShowHandovers]=useState(true)
   const [showRevisits,setShowRevisits]=useState(true)
   const [view,setView]=useState<'month'|'week'|'agenda'>('month')
   const [revisits,setRevisits]=useState<{id:string;title:string;revisit_on:string}[]>([])
  const {from,to}=useMemo(()=>calendarMonthRange(month.getFullYear(),month.getMonth()),[month])
  useEffect(()=>{if(!company)return;let live=true;void supabase.from('decisions').select('id,title,revisit_on').eq('company_id',company.id).is('deleted_at',null).gte('revisit_on',from).lte('revisit_on',to).then(({data,error})=>{if(live)setRevisits(!error&&Array.isArray(data)?data.filter((d):d is {id:string;title:string;revisit_on:string}=>Boolean(d.revisit_on)):[])},()=>{if(live)setRevisits([])});return()=>{live=false}},[company?.id,from,to,retry])
   const load=useCallback(()=>{let canceled=false;setBusy(true);setError('')
    void calendarCall<CalendarData>('list',null,{from,to}).then(result=>{
      if(!canceled)setData(result)
    }).catch(()=>{if(!canceled)setError('Calendar could not load. Try again.')}).finally(()=>{if(!canceled)setBusy(false)})
    return()=>{canceled=true}
  },[from,to,retry])
  useEffect(()=>load(),[load])
  useEffect(()=>{if(leaveDraftCheck.current)return;leaveDraftCheck.current=true;let live=true
    const start=new Date();const end=new Date(start.getTime()+366*86400000)
    void supabase.functions.invoke('capture-connect',{body:{action:'calendar_leave',start:start.toISOString(),end:end.toISOString()}}).then(async response=>{
      const events=Array.isArray(response.data?.events)?response.data.events as {id:string;start:string;end:string}[]:[]
      let created=false
      for(const item of events){
        const result=await supabase.rpc('create_calendar_leave_handover' as never,{p_external_event_id:item.id,p_starts_at:item.start,p_ends_at:item.end} as never)
        if(result.data)created=true
      }
      if(live&&created){setNotice('A leave handover draft was created from your connected calendar.');reload()}
    }).catch(()=>{})
    return()=>{live=false}
  },[])
  useEffect(()=>{if(!form)return;let live=true
    void Promise.all([calendarCall<CalendarPerson[]>('people'),calendarCall<CalendarDecision[]>('decisions')]).then(([p,d])=>{
      if(live){setPeople(Array.isArray(p)?p:[]);setDecisions(Array.isArray(d)?d:[])}
    }).catch(()=>{if(live)setError('Participants and decisions could not be loaded. You can still create a meeting without them.')})
    return()=>{live=false}
  },[Boolean(form)])
  function reload(){setRetry(value=>value+1)}
  function jumpToMonth(year:number,monthIndex:number){
    if(!Number.isInteger(year)||!Number.isInteger(monthIndex)||year<2000||year>2100||monthIndex<0||monthIndex>11)return
    const date=`${year}-${String(monthIndex+1).padStart(2,'0')}-01`
    setMonth(new Date(year,monthIndex,1));setSelected(date);setParams({date},{replace:true});setActive(null)
  }
  function shiftMonth(delta:number){const next=new Date(month.getFullYear(),month.getMonth()+delta,1);jumpToMonth(next.getFullYear(),next.getMonth())}
  function openForm(day?:string){setError('');setNotice('');setActive(null);setForm(makeForm(day))}
  function openEdit(event:CalendarEvent){
    setError('');setActive(null)
    setForm({id:event.id,title:event.title,kind:event.kind,details:event.details??'',
      start:localInput(new Date(event.starts_at)),end:localInput(new Date(event.ends_at)),
      reminder:String(event.remind_minutes??15),attendees:event.attendees.map(a=>a.id),decision:event.decision_id??''})
  }
  async function save(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(!form||saving)return
    const start=calendarDateTime(form.start),end=calendarDateTime(form.end)
    if(!start||!end||Date.parse(end)<=Date.parse(start)){setError('Choose a start and end time.');return}
    setSaving(true);setError('');setNotice('')
    try{
      await calendarCall(form.id?'update':'create',form.id,{
        title:form.title.trim(),kind:form.kind,details:form.details.trim(),
        starts_at:start,ends_at:end,remind_minutes:Number(form.reminder),
        attendees:form.attendees,decision_id:form.decision||null
      })
      setForm(null);setNotice(form.id?'Event updated.':'Event scheduled. Invited participants can see it in their calendar.')
      reload()
    }catch(e){
      const code=(e as {code?:string})?.code
      setError(code==='42501'?'You do not have permission to schedule this event.':'Could not save the event. Check the dates and participants.')
    }finally{setSaving(false)}
  }
  async function action(operation:'cancel'|'respond',id:string,status?:string){
    setSaving(true);setError('');setNotice('')
    try{
      await calendarCall(operation,id,status?{status}:{})
      setActive(null);setNotice(operation==='cancel'?'Event cancelled.':status==='accepted'?'Invitation accepted.':'Invitation declined.')
      reload()
    }catch{setError('Could not update this event. Please try again.')}
    finally{setSaving(false)}
  }
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||data?.timezone||'UTC'
  const events=data?.events??[],tasks=data?.tasks??[],handovers=data?.handovers??[]
  const days=useMemo(()=>calendarMonthDays(month.getFullYear(),month.getMonth()),[month])
  const grouped=useMemo(()=>{
    const result=new Map<string,{events:CalendarEvent[];tasks:typeof tasks;handovers:typeof handovers;revisits:typeof revisits}>()
    for(const date of days.map(d=>d.date))result.set(date,{events:[],tasks:[],handovers:[],revisits:[]})
    for(const event of events){const key=calendarDay(event.starts_at,zone);result.get(key)?.events.push(event)}
    for(const task of tasks)result.get(task.due_date)?.tasks.push(task)
     for(const revisit of revisits)result.get(revisit.revisit_on)?.revisits.push(revisit)
    for(const h of handovers){
      for(const day of days){if(day.date>=h.starts_on&&day.date<=h.ends_on)result.get(day.date)?.handovers.push(h)}
    }
    return result
  },[days,events,tasks,handovers,revisits,zone])
  const current=grouped.get(selected)??{events:[],tasks:[],handovers:[],revisits:[]}
  const selectedDate=new Date(selected+'T12:00:00')
  const monthLabel=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric'}).format(month)
   const weekAt=days.findIndex(day=>day.date===selected)
   const visibleDays=view==='week'?days.slice(Math.floor(Math.max(0,weekAt)/7)*7,Math.floor(Math.max(0,weekAt)/7)*7+7):days
  return <main className="wc-page" aria-label="Workspace calendar">
    <div className="wc-heading wc-heading-compact"><h1 tabIndex={-1}>Calendar</h1><Button onClick={()=>openForm(selected)}>Schedule event</Button></div>
    <details className="wc-provider-sync"><summary>Google / Outlook sync</summary><CalendarSyncPanel onSynced={reload}/></details>
    <div className="wc-toolbar"><div className="wc-month-controls"><button aria-label="Previous month" onClick={()=>shiftMonth(-1)}>‹</button><div className="wc-date-selects"><label className="sr-only" htmlFor="wc-month-select">Month</label><select id="wc-month-select" aria-label="Select month" value={month.getMonth()} onChange={event=>jumpToMonth(month.getFullYear(),Number(event.target.value))}>{Array.from({length:12},(_,i)=><option value={i} key={i}>{new Intl.DateTimeFormat("en-GB",{month:"long"}).format(new Date(2026,i,1))}</option>)}</select><label className="sr-only" htmlFor="wc-year-select">Year</label><select id="wc-year-select" aria-label="Select year" value={month.getFullYear()} onChange={event=>jumpToMonth(Number(event.target.value),month.getMonth())}>{Array.from({length:101},(_,i)=><option value={2000+i} key={i}>{2000+i}</option>)}</select></div><button aria-label="Next month" onClick={()=>shiftMonth(1)}>›</button><button className="wc-today" onClick={()=>{setMonth(new Date());setSelected(todayKey());setParams({}, {replace:true})}}>Today</button></div><div className="wc-view-toggle" role="group" aria-label="Calendar view">{(["month","week","agenda"] as const).map(option=><button type="button" key={option} aria-pressed={view===option} onClick={()=>setView(option)}>{option.charAt(0).toUpperCase()+option.slice(1)}</button>)}</div><div className="wc-filters"><label><input type="checkbox" checked={showTasks} onChange={e=>setShowTasks(e.target.checked)}/> Tasks</label><label><input type="checkbox" checked={showHandovers} onChange={e=>setShowHandovers(e.target.checked)}/> Leave & cover</label><label><input type="checkbox" checked={showRevisits} onChange={e=>setShowRevisits(e.target.checked)}/> Decision revisits</label></div></div>
    {notice&&<p role="status" className="wc-notice">{notice}</p>}
    {error&&<div role="alert" className="wc-error">{error} {!form&&<button onClick={reload}>Retry</button>}</div>}
    <div className="wc-layout">
      <section className="wc-month" data-view={view} aria-label={monthLabel}>
        <div className="wc-weekdays">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><strong key={d}>{d}</strong>)}</div>
        {view==="agenda"?<div className="wc-agenda-view" aria-label="Month agenda">{days.filter(day=>day.current).map(day=>{
          const data=grouped.get(day.date),count=(data?.events.length??0)+(showTasks?(data?.tasks.length??0):0)+(showHandovers?(data?.handovers.length??0):0)+(showRevisits?(data?.revisits.length??0):0);
          return <button type="button" key={day.date} className="wc-agenda-day" aria-pressed={selected===day.date} onClick={()=>{setSelected(day.date);setParams({date:day.date},{replace:true})}}><strong>{new Intl.DateTimeFormat("en-GB",{weekday:"short",day:"numeric",month:"short"}).format(new Date(day.date+"T12:00:00Z"))}</strong><span>{count?count+" items":"Nothing scheduled"}</span></button>
        })}</div>:<div className="wc-grid">{visibleDays.map(day=>{
          const entries=grouped.get(day.date)
          const visible=[
            ...(entries?.events??[]).map(e=>({id:e.id,title:e.title,kind:"event"})),
            ...(showTasks?(entries?.tasks??[]):[]).map(t=>({id:t.id,title:t.title,kind:"task"})),
            ...(showHandovers?(entries?.handovers??[]):[]).map(h=>({id:h.id,title:h.title,kind:"handover"})),
            ...(showRevisits?(entries?.revisits??[]):[]).map(d=>({id:d.id,title:d.title,kind:"revisit"}))
          ]
          return <button type="button" key={day.date} className="wc-day" data-current={day.current} data-selected={selected===day.date} data-today={todayKey()===day.date} onClick={()=>{setSelected(day.date);setParams({date:day.date},{replace:true});setActive(null)}} aria-label={day.date+": "+visible.length+" calendar items"} aria-pressed={selected===day.date}>
            <span className="wc-day-number">{Number(day.date.slice(-2))}</span><span className="wc-day-items">
              {visible.slice(0,2).map(item=><CalendarEntry key={item.kind+item.id} kind={item.kind} title={item.title}>{item.kind==="revisit"?"Review: ":""}{item.title}</CalendarEntry>)}
              {visible.length>2&&<span className="wc-more-count">+{visible.length-2} more</span>}
            </span>
          </button>
        })}</div>}
      </section>
      <section className="wc-agenda" aria-label="Selected day agenda">
        <div className="wc-agenda-heading"><div><h2>{new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'}).format(selectedDate)}</h2><span>{zone} · Your device timezone</span></div></div>
        {busy&&<p role="status">Loading calendar…</p>}
        {!busy&&current.events.length===0&&(!showTasks||current.tasks.length===0)&&(!showHandovers||current.handovers.length===0)&&(!showRevisits||current.revisits.length===0)&&<p className="wc-empty">Nothing scheduled for this day. <button type="button" onClick={()=>openForm(selected)}>Add event</button> or <Link to="/app/handovers">Plan a handover</Link>.</p>}
        {current.events.map(e=><article className="wc-agenda-item" key={e.id}><span className="wc-category">{e.kind==='meeting'?'Meeting':'Follow-up'}</span><h3>{e.title}</h3><p>{calendarTime(e.starts_at,zone)} – {calendarTime(e.ends_at,zone)}</p>{e.attendees.length>0&&<p>{e.attendees.length} invited {e.attendees.length===1?'participant':'participants'}</p>}<button onClick={()=>{setActive(e);setForm(null)}}>View details</button></article>)}
        {showTasks&&current.tasks.map(t=><article className="wc-agenda-item" key={t.id}><span className="wc-category">Task · {t.status==='done'?'Done':t.status==='in_progress'?'In progress':'Open'}</span><h3>{t.title}</h3><p>{t.due_time?'Due '+t.due_time.slice(0,5):'Due on this day'}</p><Link to={'/app?task='+t.id}>Open task</Link></article>)}
        {showRevisits&&current.revisits.map(d=><article className="wc-agenda-item" key={d.id}><span className="wc-category">Decision revisit</span><h3>{d.title}</h3><Link to="/app/decision-log">Open Decision log</Link></article>)}
         {showHandovers&&current.handovers.map(h=><article className="wc-agenda-item" key={h.id}><span className="wc-category">Handover</span><h3>{h.title}</h3><p>{h.starts_on} to {h.ends_on}</p><Link to={'/app/handovers/'+h.id}>View handover</Link></article>)}
      </section>
    </div>
    {active&&<div className="wc-panel-overlay" onClick={()=>setActive(null)}><section className="wc-event-panel" role="dialog" aria-modal="true" aria-label="Event details" onClick={e=>e.stopPropagation()}><div className="wc-panel-title"><h2>{active.title}</h2><button aria-label="Close event" onClick={()=>setActive(null)}>×</button></div><p className="wc-category">{active.kind==='meeting'?'Meeting':'Follow-up'} · {active.participation}</p><p>{new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:zone}).format(new Date(active.starts_at))} – {calendarTime(active.ends_at,zone)}</p>{active.details&&<p className="wc-detail-copy">{active.details}</p>}{active.attendees.length>0&&<><h3>Participants</h3><ul>{active.attendees.map(p=><li key={p.id}>{p.name} · {p.status}</li>)}</ul></>}{active.decision_id&&<Link to={'/app/role-record?section=decision&record='+active.decision_id}>Open linked decision</Link>}{active.mine?<div className="wc-form-actions"><Button onClick={()=>openEdit(active)}>Edit</Button><Button variant="danger" disabled={saving} onClick={()=>{if(window.confirm('Cancel this event for all participants?'))void action('cancel',active.id)}}>Cancel event</Button></div>:<div className="wc-form-actions"><Button disabled={saving} onClick={()=>void action('respond',active.id,'accepted')}>Accept</Button><Button variant="secondary" disabled={saving} onClick={()=>void action('respond',active.id,'declined')}>Decline</Button></div>}</section></div>}
    {form&&<div className="wc-panel-overlay" onClick={()=>setForm(null)}><section className="wc-event-panel" role="dialog" aria-modal="true" aria-labelledby="wc-form-title" onClick={e=>e.stopPropagation()}><div className="wc-panel-title"><h2 id="wc-form-title">{form.id?'Edit event':'Schedule event'}</h2><button aria-label="Close editor" onClick={()=>setForm(null)}>×</button></div><form className="wc-event-form" onSubmit={e=>void save(e)}><label>Title<input required maxLength={180} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Sprint review"/></label><label>Type<select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value as EventForm['kind']})}><option value="meeting">Meeting</option><option value="followup">Follow-up</option></select></label><label>Start (device time)<input type="datetime-local" required value={form.start} onChange={e=>setForm({...form,start:e.target.value})}/></label><label>End (device time)<input type="datetime-local" required value={form.end} onChange={e=>setForm({...form,end:e.target.value})}/></label><label>Reminder<select value={form.reminder} onChange={e=>setForm({...form,reminder:e.target.value})}><option value="0">At start</option><option value="15">15 minutes before</option><option value="60">1 hour before</option><option value="1440">1 day before</option></select></label><label>Notes<textarea rows={3} maxLength={3000} value={form.details} onChange={e=>setForm({...form,details:e.target.value})}/></label><label>Approved decision (optional)<select value={form.decision} onChange={e=>setForm({...form,decision:e.target.value})}><option value="">No linked decision</option>{decisions.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select></label><fieldset className="wc-participants"><legend>Invite teammates (optional)</legend>{people.length===0?<p>No available teammates.</p>:<div>{people.map(p=><label key={p.id}><input type="checkbox" checked={form.attendees.includes(p.id)} onChange={e=>setForm({...form,attendees:e.target.checked?[...form.attendees,p.id]:form.attendees.filter(id=>id!==p.id)})}/>{p.name}</label>)}</div>}</fieldset>{error&&<p role="alert" className="wc-error">{error}</p>}<p className="wc-hint">Only scheduled events appear here. Decisions without a meeting or follow-up stay in Decisions.</p><div className="wc-form-actions"><Button type="submit" loading={saving}>{form.id?'Save changes':'Schedule event'}</Button><Button variant="secondary" disabled={saving} onClick={()=>setForm(null)}>Cancel</Button></div></form></section></div>}
  </main>
}
