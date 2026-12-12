import type {Provider,Tokens} from './providers.ts'
import {type ExternalCalendarEvent,type LocalCalendarEvent,writeExternalCalendar} from './calendar-sync.ts'

export type SyncRow=LocalCalendarEvent & {
  updated_at:string;cancelled_at:string|null;external_id:string|null;external_etag:string|null;origin:'local'|'external'|null;synced_at:string|null
}
export type SyncResult={imported:number;exported:number;updated:number;conflicts:number;skipped:number;failed:number;pending:number}
export type SyncSave=(action:'import'|'linked'|'updated',data:Record<string,unknown>)=>Promise<unknown>
const changed=(row:SyncRow)=>Boolean(row.synced_at&&Date.parse(row.updated_at)>Date.parse(row.synced_at)+1000)
const inRange=(row:SyncRow,from:string,to:string)=>row.starts_at>=from&&row.starts_at<to
/**
 * One bounded user-authorised reconciliation. Never delete provider events or silently
 * overwrite an event changed in both systems. Remote mutations require write consent.
 */
export async function reconcileTwoWeekCalendar(
 provider:Provider,tokens:Tokens,from:string,to:string,local:readonly SyncRow[],
 remote:readonly ExternalCalendarEvent[],save:SyncSave,request:typeof fetch=fetch
):Promise<SyncResult>{
 if(!tokens.calendar||!tokens.calendar_write||!['gcal','outlook'].includes(provider))throw Error('calendar_permission')
 if(Date.parse(to)-Date.parse(from)>15*86400000||Date.parse(to)<=Date.parse(from))throw Error('invalid_input')
 const result:SyncResult={imported:0,exported:0,updated:0,conflicts:0,skipped:0,failed:0,pending:0}
 const links=new Map(local.filter(row=>row.external_id).map(row=>[row.external_id!,row]))
 const remoteById=new Map(remote.map(item=>[item.id,item]))
 const localById=new Map(local.map(item=>[item.id,item]))
 const recovered=new Set<string>()
 let mutations=0
 const limit=40
 for(const item of remote){
  if(item.is_cancelled){result.skipped++;continue}
  const linked=links.get(item.id)
  if(!linked&&item.vimbre_id){
   const source=localById.get(item.vimbre_id)
   if(source&&!source.external_id&&source.title===item.title){
    if(mutations>=limit){result.pending++;continue}
    try{await save('linked',{event_id:source.id,external_id:item.id,etag:item.etag});recovered.add(source.id);mutations++;continue}
    catch{result.failed++;continue}
   }
  }
  if(linked){
   if(item.etag===linked.external_etag)continue
   if(changed(linked)){result.conflicts++;continue}
  }
  if(mutations>=limit){result.pending++;continue}
  try{
   const state=await save('import',{external_id:item.id,etag:item.etag,title:item.title||'Untitled event',details:item.details,starts_at:item.starts_at,ends_at:item.ends_at})
   if((state as {state?:string})?.state==='conflict')result.conflicts++
   else if((state as {state?:string})?.state!=='unchanged'){result.imported++;mutations++}
  }catch{result.failed++}
 }
 for(const row of local){
  if(recovered.has(row.id))continue
  if(row.cancelled_at||!inRange(row,from,to)){result.skipped++;continue}
  if(row.external_id){
   const external=remoteById.get(row.external_id)
   if(!external||external.is_cancelled){result.conflicts++;continue} // never resurrect a removed event
   if(!changed(row)||external.etag!==row.external_etag)continue
  }
  if(mutations>=limit){result.pending++;continue}
  try{
   const output=await writeExternalCalendar(provider,tokens,row,row.external_id,row.external_etag,request)
   await save(row.external_id?'updated':'linked',{event_id:row.id,external_id:output.id,etag:output.etag})
   if(row.external_id)result.updated++
   else result.exported++
   mutations++
  }catch(e){
   if(e instanceof Error&&e.message==='calendar_conflict')result.conflicts++
   else result.failed++
  }
 }
 return result
}
