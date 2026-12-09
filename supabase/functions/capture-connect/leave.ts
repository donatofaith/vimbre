export type CalendarLeaveEvent={id:string;start:string;end:string;kind:'calendar_leave'|'other'}
type OutlookEvent={id?:unknown;subject?:unknown;showAs?:unknown;isCancelled?:unknown;start?:{dateTime?:unknown};end?:{dateTime?:unknown};isAllDay?:unknown}
const leaveWords=/\b(annual leave|leave|pto|time off|holiday|out of office|ooo)\b/i
const iso=(value:unknown)=>typeof value==='string'&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():null
/** Maps only clear leave/out-of-office events. Ordinary meeting titles are discarded immediately. */
export function leaveEvents(value:unknown):CalendarLeaveEvent[]{
 if(!Array.isArray(value)||value.length>300)throw Error('calendar_unavailable')
 const rows:CalendarLeaveEvent[]=[]
 for(const raw of value as OutlookEvent[]){
  if(!raw||raw.isCancelled===true||typeof raw.id!=='string'||raw.id.length<1||raw.id.length>1024)continue
  const start=iso(raw.start?.dateTime),end=iso(raw.end?.dateTime)
  if(!start||!end||end<=start)continue
  const subject=typeof raw.subject==='string'?raw.subject.slice(0,300):''
  // Out-of-office is a provider-level signal. A title is accepted only when it explicitly says leave.
  if(raw.showAs==='oof'||leaveWords.test(subject))rows.push({id:raw.id,start,end,kind:'calendar_leave'})
 }
 return rows
}
