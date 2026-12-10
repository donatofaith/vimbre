-- Creates one safe draft for each confirmed calendar-leave event belonging to the signed-in employee.
create or replace function public.create_calendar_leave_handover(
  p_external_event_id text,
  p_starts_at timestamptz,
  p_ends_at timestamptz
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_company uuid := private.current_company_id();
  v_rule public.handover_trigger_rules;
  v_event public.handover_trigger_events;
  v_handover uuid;
  v_starts date;
  v_ends date;
begin
  if v_user is null or v_company is null
     or not exists (select 1 from public.profiles where id=v_user and company_id=v_company and active) then
    raise insufficient_privilege;
  end if;
  if p_external_event_id is null or char_length(p_external_event_id) not between 1 and 1024
     or p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at
     or p_ends_at > p_starts_at + interval '366 days' then
    raise invalid_parameter_value;
  end if;

  select * into v_rule
  from public.handover_trigger_rules
  where company_id=v_company and trigger_type='calendar_leave' and enabled
  limit 1;
  if not found then return null; end if;

  v_starts := p_starts_at::date;
  v_ends := case
    when p_ends_at::time = time '00:00' and p_ends_at::date > v_starts then p_ends_at::date - 1
    else p_ends_at::date
  end;
  if v_ends < v_starts then v_ends := v_starts; end if;

  insert into public.handover_trigger_events(
    company_id,owner_id,trigger_rule_id,trigger_type,external_event_id,starts_on,ends_on
  ) values (
    v_company,v_user,v_rule.id,'calendar_leave',p_external_event_id,v_starts,v_ends
  )
  on conflict (company_id,trigger_type,external_event_id) do nothing
  returning * into v_event;

  if not found then
    select handover_id into v_handover from public.handover_trigger_events
    where company_id=v_company and trigger_type='calendar_leave' and external_event_id=p_external_event_id;
    return v_handover;
  end if;

  insert into public.work_handovers(
    company_id,owner_id,role_id,title,starts_on,ends_on,created_by,handover_type,sections,inclusions
  ) values (
    v_company,v_user,private.ensure_role(v_user),'Leave handover',v_starts,v_ends,v_user,'leave','{}'::jsonb,'[]'::jsonb
  ) returning id into v_handover;

  update public.handover_trigger_events
  set handover_id=v_handover,processed_at=now()
  where id=v_event.id;

  insert into private.handover_notifications(handover_id,owner_id,message)
  values(v_handover,v_user,'A handover draft was created from your connected calendar leave.');

  return v_handover;
end $$;

revoke all on function public.create_calendar_leave_handover(text,timestamptz,timestamptz) from public,anon;
grant execute on function public.create_calendar_leave_handover(text,timestamptz,timestamptz) to authenticated;
