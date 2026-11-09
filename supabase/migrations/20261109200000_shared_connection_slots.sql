create table private.capture_mcp_slots (
  company_id uuid not null references public.companies(id) on delete cascade,
  endpoint_hash text not null,
  connected_by uuid not null references public.profiles(id) on delete cascade,
  primary key (company_id, endpoint_hash)
);
alter table private.capture_mcp_slots enable row level security;
revoke all on private.capture_mcp_slots from public, anon, authenticated, service_role;

create function private.capture_slot_limit(workspace uuid)
returns integer language sql stable set search_path='' as $$
  select case private.billing_effective_plan(workspace)
    when 'trial' then 2 when 'free' then 2 when 'starter' then 4
    when 'growth' then 6 when 'business' then 8 when 'enterprise' then 10 else 0 end
$$;
revoke all on function private.capture_slot_limit(uuid) from public, anon, authenticated;

create function private.capture_slot_count(workspace uuid)
returns integer language sql stable set search_path='' as $$
  select (select count(distinct provider) from private.capture_connections where company_id=workspace)
       + (select count(*) from private.capture_mcp_slots where company_id=workspace)
$$;
revoke all on function private.capture_slot_count(uuid) from public, anon, authenticated;

create or replace function private.capture_connection_plan_guard(p_action text,p_user uuid,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare workspace uuid; tool text;
begin
  if p_action not in ('state_create','store','get') then return; end if;
  select company_id into workspace from public.profiles where id=p_user and active;
  if workspace is null then raise insufficient_privilege; end if;
  -- Existing connections remain usable after a downgrade. Only new slots are blocked.
  if p_action='get' then return; end if;
  tool := p_data->>'provider';
  perform pg_advisory_xact_lock(hashtextextended(workspace::text, 481072));
  if exists(select 1 from private.capture_connections where company_id=workspace and provider=tool) then return; end if;
  if private.capture_slot_count(workspace)>=private.capture_slot_limit(workspace) then
    raise exception 'connected_tool_limit' using errcode='22023';
  end if;
end
$$;

create function public.capture_mcp_slot(p_endpoint text, p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare workspace uuid; actor uuid := auth.uid(); fingerprint text; slots integer; used integer;
begin
  select company_id into workspace from public.profiles where id=actor and active;
  if workspace is null or not exists(select 1 from auth.users where id=actor and email_confirmed_at is not null) then
    raise insufficient_privilege;
  end if;
  if p_action is null or p_action not in ('check','connect','disconnect') or p_endpoint is null
     or length(p_endpoint)>1024 or p_endpoint !~ '^https://[^/?#@[:space:]]+(/[^?#[:space:]]*)?$' then
    raise invalid_parameter_value;
  end if;
  fingerprint := encode(extensions.digest(p_endpoint,'sha256'),'hex');
  perform pg_advisory_xact_lock(hashtextextended(workspace::text, 481072));
  slots := private.capture_slot_limit(workspace);
  used := private.capture_slot_count(workspace);
  if p_action='disconnect' then
    delete from private.capture_mcp_slots where company_id=workspace and endpoint_hash=fingerprint
      and (connected_by=actor or exists(select 1 from public.companies where id=workspace and created_by=actor));
  elsif not exists(select 1 from private.capture_mcp_slots where company_id=workspace and endpoint_hash=fingerprint) then
    if used>=slots then return jsonb_build_object('allowed',false,'used',used,'limit',slots); end if;
    if p_action='connect' then
      insert into private.capture_mcp_slots values(workspace,fingerprint,actor);
    end if;
  end if;
  return jsonb_build_object('allowed',true,'used',private.capture_slot_count(workspace),'limit',slots);
end
$$;
revoke all on function public.capture_mcp_slot(text,text) from public, anon, service_role;
grant execute on function public.capture_mcp_slot(text,text) to authenticated;
