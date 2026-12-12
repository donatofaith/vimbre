-- Verified against existing work_handovers and calendar_events schemas.
-- Generate one idempotent handover-due follow-up three days before leave,
-- plus a return briefing on the entered Return date. Drafts are excluded.
create table if not exists private.handover_calendar_links (
 handover_id uuid not null references public.work_handovers(id) on delete cascade,
 label text not null check(label in ('due','return')),
 event_id uuid not null references private.calendar_events(id) on delete cascade,
 primary key(handover_id,label),
 unique(event_id)
);
alter table private.handover_calendar_links enable row level security;
revoke all on private.handover_calendar_links from public,anon,authenticated;

create or replace function private.sync_handover_calendar_entries()
returns trigger language plpgsql security definer set search_path='' as $fn$
declare
 entry text; event_day date; event_start timestamptz; event_title text;
 existing_event uuid;should_show boolean;
begin
 if tg_op='DELETE' then
  update private.calendar_events e set cancelled_at=now(),updated_at=now()
   from private.handover_calendar_links l where l.handover_id=old.id and l.event_id=e.id and e.cancelled_at is null;
  return old;
 end if;
 foreach entry in array array['due','return'] loop
  should_show:=new.handover_type='leave'
    and new.status in ('pending','approved','completed')
    and new.deleted_at is null
    and new.starts_on is not null
    and (entry='due' or (new.ends_on is not null and new.return_unknown is not true));
  select l.event_id into existing_event
   from private.handover_calendar_links l where l.handover_id=new.id and l.label=entry;
  if not should_show then
   if existing_event is not null then
    update private.calendar_events set cancelled_at=coalesce(cancelled_at,now()),updated_at=now() where id=existing_event and cancelled_at is null;
   end if;
   continue;
  end if;
  event_day:=case when entry='due' then new.starts_on-3 else new.ends_on end;
  event_start:=(event_day::timestamp+interval '12 hours') at time zone 'UTC';
  event_title:=left(case when entry='due' then 'Handover due: ' else 'Return briefing: ' end||new.title,180);
  if existing_event is null then
   insert into private.calendar_events(company_id,owner_id,kind,title,details,starts_at,ends_at,remind_minutes)
   values(new.company_id,new.owner_id,'followup',event_title,
     case when entry='due' then 'Check that your leave handover is ready.' else 'Review what happened during your absence.' end,
     event_start,event_start+interval '30 minutes',1440)
   returning id into existing_event;
   insert into private.handover_calendar_links(handover_id,label,event_id)
   values(new.id,entry,existing_event);
  else
   update private.calendar_events
    set company_id=new.company_id,owner_id=new.owner_id,title=event_title,
        starts_at=event_start,ends_at=event_start+interval '30 minutes',
        cancelled_at=null,updated_at=now()
    where id=existing_event;
  end if;
 end loop;
 return new;
end;$fn$;
revoke all on function private.sync_handover_calendar_entries() from public,anon,authenticated;

drop trigger if exists handover_calendar_entries on public.work_handovers;
create trigger handover_calendar_entries after insert or update of
  handover_type,status,starts_on,ends_on,return_unknown,deleted_at,title,owner_id
 on public.work_handovers for each row
 execute function private.sync_handover_calendar_entries();

-- Existing records are not rewritten automatically. Only new/updated handovers are synced.
