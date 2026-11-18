export type CalendarEvent={id:string;title:string;kind:'meeting'|'followup';details:string;starts_at:string;ends_at:string;remind_minutes:number|null;decision_id:string|null;mine:boolean;participation:string;attendees:{id:string;name:string;status:string}[]}
export type CalendarTask={id:string;title:string;due_date:string;due_time:string|null;status:string;source_kind:string}
export type CalendarHandover={id:string;title:string;starts_on:string;ends_on:string;status:string}
export type CalendarData={timezone:string;from:string;to:string;events:CalendarEvent[];tasks:CalendarTask[];handovers:CalendarHandover[]}
export type CalendarPerson={id:string;name:string}
export type CalendarDecision={id:string;title:string}
export function calendarDay(iso:string,timezone:string):string{
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(iso))
  const take=(type:string)=>parts.find(part=>part.type===type)?.value??''
  return take('year')+'-'+take('month')+'-'+take('day')
}
export function calendarMonthDays(year:number,month:number):{date:string;current:boolean}[]{
  const start=new Date(Date.UTC(year,month,1))
  const offset=(start.getUTCDay()+6)%7
  return Array.from({length:42},(_,i)=>{
    const day=new Date(Date.UTC(year,month,i-offset+1))
    return {date:day.toISOString().slice(0,10),current:day.getUTCMonth()===month}
  })
}
export function calendarMonthRange(year:number,month:number){
  const days=calendarMonthDays(year,month)
  return {from:days[0].date,to:days[days.length-1].date}
}
export function calendarDateTime(value:string):string{
  const date=new Date(value)
  return Number.isFinite(date.getTime())?date.toISOString():''
}
export function calendarTime(value:string,timezone:string):string{
  return new Intl.DateTimeFormat('en-GB',{timeZone:timezone,hour:'2-digit',minute:'2-digit'}).format(new Date(value))
}
