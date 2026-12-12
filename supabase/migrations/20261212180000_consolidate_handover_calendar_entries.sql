-- Consolidate the two handover reminder generators into the owner/cover-aware implementation.
-- Cancel duplicate events, retaining their links for calendar reconciliation.
drop trigger if exists handover_calendar_entries on public.work_handovers;
update private.calendar_events e set cancelled_at=coalesce(e.cancelled_at,now()),updated_at=now()
from private.handover_calendar_links l where l.event_id=e.id and e.cancelled_at is null;
create or replace function private.update_handover_calendar_entries()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 viewer uuid; tz text; entry_type text; calendar_date date; event_title text;
 event_details text; event_start timestamptz; matching_event uuid;
 active_leave boolean;
begin
 if TG_OP='DELETE' then
  update private.calendar_events e set cancelled_at=coalesce(e.cancelled_at,now()),updated_at=now() from private.handover_calendar_entries l where l.handover_id=old.id and l.event_id=e.id and e.cancelled_at is null;
  return old;
 end if;
 if new.status='completed' then return new;end if;
 -- Former cover people must not retain active reminders after reassignment.
 if TG_OP='UPDATE' then
  if old.cover_id is distinct from new.cover_id or old.owner_id is distinct from new.owner_id then
   update private.calendar_events e
   set title=left('Cancelled: '||e.title,180),
       details='Handover cover assignment changed. This reminder is no longer current.',
       updated_at=now()
   from private.handover_calendar_entries l
   where l.handover_id=new.id and l.event_id=e.id
     and l.viewer_id is distinct from new.owner_id and l.viewer_id is distinct from new.cover_id
     and e.title not like 'Cancelled: %';
  end if;
 end if;
 active_leave:=new.handover_type='leave' and new.deleted_at is null
   and new.status in ('pending','approved')
   and new.starts_on is not null
   and (new.ends_on is null or new.ends_on >= (current_date-1));
 for viewer in
  select distinct person_id from (
   select new.owner_id as person_id union all select new.cover_id
  ) people where person_id is not null and exists(
    select 1 from public.profiles pr where pr.id=person_id
    and pr.company_id=new.company_id and pr.active=true
  )
 loop
  select coalesce(nullif(timezone,''),'UTC') into tz
  from public.work_preferences where owner_id=viewer;
  tz:=coalesce(tz,'UTC');
  for entry_type in select unnest(array['handover_due','return_briefing']::text[]) loop
   calendar_date:=case when entry_type='handover_due' then new.starts_on-3 else new.ends_on end;
   event_title:=case when entry_type='handover_due' then 'Handover due: ' else 'Return briefing: ' end||
     left(coalesce(new.title,'Leave'),140);
   event_details:=case when entry_type='handover_due'
     then 'Confirm cover, priorities and approval before leave.'
     else 'Review what happened during cover and take back responsibilities.' end;
   if not active_leave or (entry_type='return_briefing' and (coalesce(new.return_unknown,false) or new.ends_on is null or new.ends_on<new.starts_on)) then
     -- Existing provider entries remain readable as cancelled until reconciled;
     -- do not generate new entries for cancelled or incomplete leave.
     update private.calendar_events e set title=left('Cancelled: '||e.title,180),
       details='This handover is cancelled. Do not rely on this reminder.',
       updated_at=now()
     from private.handover_calendar_entries l
     where l.handover_id=new.id and l.viewer_id=viewer
       and l.reminder_kind=entry_type and l.event_id=e.id
       and e.title not like 'Cancelled: %';
     continue;
   end if;
   event_start:=(calendar_date::timestamp+interval '9 hours') at time zone tz;
   select l.event_id into matching_event
   from private.handover_calendar_entries l
   where l.handover_id=new.id and l.viewer_id=viewer and l.reminder_kind=entry_type;
   if matching_event is null then
     insert into private.calendar_events(company_id,owner_id,kind,title,details,starts_at,ends_at,remind_minutes)
     values(new.company_id,viewer,'followup',left(event_title,180),event_details,
       event_start,event_start+interval '30 minutes',
       case when entry_type='handover_due' then 1440 else 0 end)
     returning id into matching_event;
     insert into private.handover_calendar_entries(handover_id,viewer_id,reminder_kind,event_id)
     values(new.id,viewer,entry_type,matching_event);
   else
     update private.calendar_events set title=left(event_title,180),details=event_details,
       starts_at=event_start,ends_at=event_start+interval '30 minutes',
       cancelled_at=null,updated_at=now()
     where id=matching_event and company_id=new.company_id and owner_id=viewer
       and (title is distinct from left(event_title,180) or details is distinct from event_details
         or starts_at is distinct from event_start or cancelled_at is not null);
   end if;
  end loop;
 end loop;
 return new;
end;
$$;

revoke all on function private.update_handover_calendar_entries() from public,anon,authenticated;
drop trigger if exists handover_calendar_entries_refresh on public.work_handovers;
create trigger handover_calendar_entries_refresh after insert or update of status,starts_on,ends_on,owner_id,cover_id,deleted_at,return_unknown,title,handover_type on public.work_handovers for each row execute function private.update_handover_calendar_entries();
drop trigger if exists handover_calendar_entries_delete on public.work_handovers;
create trigger handover_calendar_entries_delete before delete on public.work_handovers for each row execute function private.update_handover_calendar_entries();
