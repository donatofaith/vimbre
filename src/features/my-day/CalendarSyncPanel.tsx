import {useEffect,useState} from 'react'
import {connectionCall} from '../capture/capture-api'
import './calendar-sync-panel.css'

type Provider='gcal'|'outlook'
type ConnectionState={configured:boolean;enabled:boolean;connected:boolean;write:boolean}
type SyncStatus={calendar:Record<Provider,ConnectionState>}
type SyncResult={provider:Provider;imported:number;exported:number;updated:number;conflicts:number;skipped:number;failed:number;pending:number}
const names:Record<Provider,string>={gcal:'Google Calendar',outlook:'Outlook Calendar'}
function twoWeeks(){
 const now=new Date()
 const from=new Date(now.getFullYear(),now.getMonth(),now.getDate())
 const to=new Date(now.getFullYear(),now.getMonth(),now.getDate()+14)
 return {from:from.toISOString(),to:to.toISOString()}
}
export function CalendarSyncPanel({onSynced}:{onSynced?:()=>void}={}){
 const [status,setStatus]=useState<SyncStatus|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState<Provider|null>(null)
 const [results,setResults]=useState<Partial<Record<Provider,SyncResult>>>({})
 const [checked,setChecked]=useState(false)
 async function reload(){
  try{
   const next=await connectionCall({action:'calendar_status'}) as unknown as SyncStatus
   setStatus(next);setError('')
  }catch{setError('Calendar connections could not be checked. Retry.')}
 }
 useEffect(()=>{void reload()},[])
 async function connect(provider:Provider){
  setBusy(provider);setError('')
  try{
   const result=await connectionCall({action:'connect',provider,calendar:true,calendar_write:true})
   const url=result.url??''
   const expected=provider==='gcal'?'accounts.google.com':'login.microsoftonline.com'
   if(!url.startsWith('https://'+expected+'/')||!result.state||!/^[a-f0-9]{64}$/.test(result.state))throw Error('Calendar connection could not be started.')
   sessionStorage.setItem('vimbre:tool-connect-state',result.state)
   sessionStorage.setItem('vimbre:tool-connect-return','settings')
   window.location.assign(url)
  }catch(e){setError(e instanceof Error?e.message:'Could not start calendar connection.');setBusy(null)}
 }
 async function sync(provider:Provider){
  setBusy(provider);setError('')
  try{
   const result=await connectionCall({action:'calendar_sync',provider,...twoWeeks()}) as unknown as SyncResult
   setResults(old=>({...old,[provider]:result}));onSynced?.()
  }catch(e){setError(e instanceof Error?e.message:'Calendar sync did not complete.')}
  finally{setBusy(null)}
 }
 return <section className="wc-sync-panel" aria-label="Two-week calendar sync">
  <div className="wc-sync-intro"><div><h2>Two-week calendar sync</h2><p>Bring in meetings and send your Vimbre events to Google or Outlook for the next 14 days.</p></div><button type="button" aria-label="Refresh calendar connections" title="Refresh calendar connections" onClick={()=>void reload()}>↻</button></div>
  <p className="wc-sync-consent">Calendar edits require explicit provider permission. Conflicting changes are never overwritten and no events are deleted. Sync runs when you choose it.</p>
  {error&&<p role="alert" className="wc-sync-error">{error}</p>}
  {!status?<p role="status">Checking calendar connections…</p>:<div className="wc-sync-options">{(['gcal','outlook'] as const).map(provider=>{
   const item=status.calendar?.[provider],result=results[provider]
   if(!item)return null
   return <div className="wc-sync-option" key={provider}>
    <div><strong>{names[provider]}</strong><small>{!item.configured?'Provider setup needed':!item.enabled?'Disabled by workspace administrator':!item.connected?'Not connected':!item.write?'Reconnect for calendar edit access':'Connected for two-way sync'}</small></div>
    {!item.configured||!item.enabled?<span className="wc-sync-unavailable">{!item.enabled?'Enable in Connected tools':'Unavailable'}</span>:item.connected&&item.write?<button type="button" disabled={busy!==null} onClick={()=>void sync(provider)}>{busy===provider?'Syncing…':'Sync 14 days'}</button>:<button type="button" disabled={busy!==null} onClick={()=>void connect(provider)}>{busy===provider?'Connecting…':item.connected?'Upgrade access':'Connect'}</button>}
    {result&&<p className="wc-sync-result" role="status">{result.imported} imported · {result.exported} exported · {result.updated} updated{result.conflicts>0?' · '+result.conflicts+' conflicts':''}{result.failed>0?' · '+result.failed+' failed':''}{result.pending>0?' · '+result.pending+' remaining (run again)':''}</p>}
   </div>
  })}</div>}
  <button type="button" className="wc-sync-refresh" onClick={()=>void reload()}>Refresh connections</button>
 </section>
}
