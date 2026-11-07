create table private.capture_transcription_months (
  company_id uuid references public.companies(id) on delete cascade,
  month_start date,
  used_seconds integer not null check (used_seconds >= 0),
  primary key (company_id, month_start)
);
alter table private.capture_transcription_months enable row level security;
revoke all on private.capture_transcription_months from public, anon, authenticated, service_role;

create table private.capture_enterprise_limits (
  company_id uuid primary key references public.companies(id) on delete cascade,
  monthly_seconds integer not null check (monthly_seconds > 0)
);
alter table private.capture_enterprise_limits enable row level security;
revoke all on private.capture_enterprise_limits from public, anon, authenticated, service_role;

create function private.capture_transcription_usage(p_user uuid, p_seconds integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  workspace uuid;
  usage_month date := date_trunc('month', now() at time zone 'UTC')::date;
  ceiling integer;
  used integer;
  availability text;
begin
  availability := private.capture_recording_allowance(p_user, false);
  if availability not in ('allowed', 'recording_limit') then
    return jsonb_build_object('code', availability);
  end if;
  select company_id into workspace from public.profiles where id=p_user and active;
  if workspace is null then return jsonb_build_object('code','access_denied'); end if;
  if p_seconds is not null then
    if p_seconds not between 1 and 1800 then return jsonb_build_object('code','audio_duration'); end if;
    perform pg_advisory_xact_lock(hashtextextended(workspace::text, 481071));
  end if;
  ceiling := case private.billing_effective_plan(workspace)
    when 'trial' then 600 when 'free' then 600 when 'starter' then 7200 when 'growth' then 36000
    when 'business' then 108000 when 'enterprise' then
      (select monthly_seconds from private.capture_enterprise_limits where company_id=workspace)
    else 0 end;
  if ceiling is null then return jsonb_build_object('code','transcription_plan_unconfigured'); end if;

  select coalesce((select t.used_seconds from private.capture_transcription_months t
    where t.company_id=workspace and t.month_start=usage_month), 0) into used;
  if ceiling-used < coalesce(p_seconds, 1) then
    availability := 'transcription_monthly_limit';
  elsif availability='allowed' and p_seconds is not null then
    availability := private.capture_recording_allowance(p_user, true);
    if availability='allowed' then
      used := used+p_seconds;
      insert into private.capture_transcription_months values(workspace, usage_month, used)
      on conflict on constraint capture_transcription_months_pkey do update set used_seconds=excluded.used_seconds;
    end if;
  end if;
  return jsonb_build_object('code',availability,'limit_seconds',ceiling,
    'remaining_seconds',greatest(0,ceiling-used),'reset_date',(usage_month+interval '1 month')::date);
end
$$;
revoke all on function private.capture_transcription_usage(uuid,integer) from public, anon, authenticated;
grant execute on function private.capture_transcription_usage(uuid,integer) to service_role;

create function public.capture_transcription_usage(p_user uuid, p_seconds integer default null)
returns jsonb language sql security invoker set search_path='' as $$
  select private.capture_transcription_usage(p_user,p_seconds)
$$;
revoke all on function public.capture_transcription_usage(uuid,integer) from public, anon, authenticated;
grant execute on function public.capture_transcription_usage(uuid,integer) to service_role;

create function private.capture_connection_plan_guard(p_action text,p_user uuid,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare
  workspace uuid;
  tool text;
  slots integer;
  chosen text[];
begin
  if p_action not in ('state_create','store','get') then return; end if;
  select company_id into workspace from public.profiles where id=p_user and active;
  if workspace is null then raise insufficient_privilege; end if;
  if p_action='get' then
    select provider into tool from private.capture_connections
      where id=(p_data->>'id')::uuid and user_id=p_user and company_id=workspace;
    if coalesce(p_data->>'disconnect','false')='true' then return; end if;
  else
    tool := p_data->>'provider';
  end if;
  if tool is null or tool in ('gmail','drive') then return; end if;
  if p_action='store' then
    perform pg_advisory_xact_lock(hashtextextended(workspace::text, 481072));
  end if;
  slots := case private.billing_effective_plan(workspace)
    when 'trial' then 2 when 'free' then 2 when 'starter' then 4 when 'growth' then 8
    when 'business' then null when 'enterprise' then null else 0 end;
  if slots is null then return; end if;
  select array(select c.provider from private.capture_connections c where c.company_id=workspace
    and c.provider not in ('gmail','drive') group by c.provider order by c.provider limit slots)
    into chosen;
  if tool=any(chosen) then return; end if;
  if cardinality(chosen)>=slots then raise exception 'connected_tool_limit' using errcode='22023'; end if;
end
$$;
revoke all on function private.capture_connection_plan_guard(text,uuid,jsonb) from public, anon, authenticated;
grant execute on function private.capture_connection_plan_guard(text,uuid,jsonb) to service_role;

create or replace function public.capture_connection_service(p_action text,p_user uuid,p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
  perform private.capture_connection_plan_guard(p_action,p_user,p_data);
  return private.capture_connection_bound(p_action,p_user,p_data);
end
$$;
