import type {Provider,Tokens} from './providers.ts'

export type ExternalCalendarEvent={id:string;etag:string;title:string;details:string;starts_at:string;ends_at:string;is_cancelled:boolean;vimbre_id?:string}
export type LocalCalendarEvent={id:string;title:string;details:string;starts_at:string;ends_at:string}
const maxBody=1_000_000
const validId=(id:string)=>typeof id==='string'&&id.length>0&&id.length<=300&&!/[\u0000-\u001f]/.test(id)
const date=(input:unknown)=>{
 const raw=String(input??'')
 const time=Date.parse(raw)
 return Number.isFinite(time)?new Date(time).toISOString():null
}
async function readJson(response:Response){
 if(!response.ok)throw Error([401,403].includes(response.status)?'calendar_permission':response.status===429?'provider_busy':'calendar_unavailable')
 const text=await response.text()
 if(text.length>maxBody)throw Error('calendar_unavailable')
 try{return JSON.parse(text)}catch{throw Error('calendar_unavailable')}
}
function endpoint(provider:Provider){
 if(provider==='gcal')return 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
 if(provider==='outlook')return 'https://graph.microsoft.com/v1.0/me/events'
 throw Error('invalid_input')
}
export async function listExternalCalendar(provider:Provider,tokens:Tokens,from:string,to:string,request:typeof fetch=fetch):Promise<ExternalCalendarEvent[]>{
 if(!tokens.calendar||!['gcal','outlook'].includes(provider))throw Error('calendar_permission')
 const start=Date.parse(from),end=Date.parse(to)
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end-start>62*86400000)throw Error('invalid_input')
 const google=provider==='gcal'
 const query=google?new URLSearchParams({timeMin:new Date(start).toISOString(),timeMax:new Date(end).toISOString(),singleEvents:'true',maxResults:'250',fields:'nextPageToken,items(id,etag,summary,description,start,end,status,updated,extendedProperties(private(vimbreId)))'})
   :new URLSearchParams({startDateTime:new Date(start).toISOString(),endDateTime:new Date(end).toISOString(),'$top':'250','$select':'id,changeKey,subject,bodyPreview,start,end,isCancelled,transactionId'})
 const url=google?endpoint(provider)+'?'+query:'https://graph.microsoft.com/v1.0/me/calendarView?'+query
 const response=await request(url,{headers:{Authorization:'Bearer '+tokens.access_token,...(google?{}:{Prefer:'outlook.timezone="UTC"'})},redirect:'error',signal:AbortSignal.timeout(15000)})
 const json=await readJson(response)
 if(google&&json.nextPageToken||!google&&json['@odata.nextLink']||!Array.isArray(google?json.items:json.value))throw Error('calendar_unavailable')
 const list=google?json.items:json.value
 const events:ExternalCalendarEvent[]=[]
 for(const raw of list){
  const starts=date(google?raw.start?.dateTime:raw.start?.dateTime+'Z')
  const ends=date(google?raw.end?.dateTime:raw.end?.dateTime+'Z')
  if(!validId(raw.id)||!starts||!ends||Date.parse(ends)<=Date.parse(starts))continue // skip all-day and invalid events
  events.push({id:raw.id,etag:String(google?raw.etag??'':raw.changeKey??'').slice(0,250),
   title:String(google?raw.summary??'':raw.subject??'').slice(0,180),
   details:String(google?raw.description??'':raw.bodyPreview??'').slice(0,2000),
   starts_at:starts,ends_at:ends,is_cancelled:google?raw.status==='cancelled':Boolean(raw.isCancelled),
   ...(typeof (google?raw.extendedProperties?.private?.vimbreId:raw.transactionId)==='string'?{vimbre_id:google?raw.extendedProperties.private.vimbreId:String(raw.transactionId).replace(/^vimbre-/,'')}:{} )})
 }
 return events
}
export async function writeExternalCalendar(provider:Provider,tokens:Tokens,event:LocalCalendarEvent,remoteId:string|null=null,etag:string|null=null,request:typeof fetch=fetch):Promise<{id:string;etag:string}>{
 if(!tokens.calendar||!tokens.calendar_write||!['gcal','outlook'].includes(provider))throw Error('calendar_permission')
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(event.id)||!event.title.trim()||event.title.length>180||event.details.length>2000)throw Error('invalid_input')
 const start=date(event.starts_at),end=date(event.ends_at)
 if(!start||!end||Date.parse(end)<=Date.parse(start)||Date.parse(end)-Date.parse(start)>86400000)throw Error('invalid_input')
 if(remoteId&&!validId(remoteId))throw Error('invalid_input')
 if(remoteId&&!etag)throw Error('calendar_conflict') // do not overwrite changes made externally without an ETag
 const google=provider==='gcal',url=endpoint(provider)+(remoteId?'/'+encodeURIComponent(remoteId):'')
 const payload=google?{...(!remoteId?{id:'vimbre'+event.id.replaceAll('-','')}:{}),summary:event.title,description:event.details,start:{dateTime:start},end:{dateTime:end},extendedProperties:{private:{vimbreId:event.id}}}
  :{subject:event.title,body:{contentType:'text',content:event.details},start:{dateTime:start.slice(0,-1),timeZone:'UTC'},end:{dateTime:end.slice(0,-1),timeZone:'UTC'},...(!remoteId?{transactionId:'vimbre-'+event.id}:{})}
 const response=await request(url,{method:remoteId?'PATCH':'POST',headers:{Authorization:'Bearer '+tokens.access_token,'Content-Type':'application/json',...(remoteId?{'If-Match':etag!}:{})},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(15000)})
 if(response.status===412||response.status===409)throw Error('calendar_conflict')
 const result=await readJson(response)
 if(!validId(result.id))throw Error('calendar_unavailable')
 return {id:result.id,etag:String(google?result.etag??'':result.changeKey??'').slice(0,250)}
}
