type ReminderHandover={starts_on:string;ends_on:string;status:string;handover_type:string}
export function handoverCalendarReminderDates(h:ReminderHandover):{handoverDue:string;returnBriefing:string}|null{
 if(h.handover_type!=='leave'||!['pending','approved'].includes(h.status)||!h.starts_on||!h.ends_on||h.ends_on<h.starts_on)return null
 const start=new Date(h.starts_on+'T12:00:00Z')
 if(!Number.isFinite(start.getTime()))return null
 start.setUTCDate(start.getUTCDate()-3)
 return {handoverDue:start.toISOString().slice(0,10),returnBriefing:h.ends_on}
}
