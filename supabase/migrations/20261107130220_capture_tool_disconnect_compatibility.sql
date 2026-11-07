create or replace function private.capture_connection_plan_guard(p_action text,p_user uuid,p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare
  workspace uuid;
  tool text;
  slots integer;
  chosen text[];
begin
  if p_action not in ('state_create','store') then return; end if;
  select company_id into workspace from public.profiles where id=p_user and active;
  if workspace is null then raise insufficient_privilege; end if;
  tool := p_data->>'provider';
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
