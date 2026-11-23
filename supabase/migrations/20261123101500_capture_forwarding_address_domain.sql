-- Return a forwarding address only when the owner's verified address matches the enabled receiving domain.
-- The inbound RPC already enforces the same domain rule; this keeps the Capture control truthful.
CREATE OR REPLACE FUNCTION private.capture_pipeline(p_operation text, p_id uuid, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid();c uuid:=private.current_company_id();s public.captures;d public.capture_items;v jsonb;result jsonb;remaining integer;target uuid;
begin
 if u is null or c is null then raise insufficient_privilege;end if;
 if p_operation='options' then
  target:=coalesce(nullif(p_data->>'owner_id','')::uuid,u);
  if not exists(select 1 from public.profiles t join public.profiles v on v.company_id=t.company_id where v.id=u and v.active and t.id=target and t.active and t.company_id=c and(target=u or v.role='hr_admin' or(v.role='manager' and v.department_id=t.department_id))) then raise insufficient_privilege;end if;
  v:=private.ai_allowance_status(c);
  remaining:=case when coalesce((v->>'enabled')::boolean,false) and not coalesce((v->>'blocked')::boolean,false) then greatest(0,least((v->>'daily_request_limit')::int-(v->>'daily_requests')::int,(v->>'monthly_request_limit')::int-(v->>'monthly_requests')::int)) else 0 end;
  return jsonb_build_object('today',(now() at time zone coalesce((select timezone from public.work_preferences where owner_id=u),'Europe/London'))::date,'remaining',remaining,'ai_enabled',coalesce((v->>'enabled')::boolean,false),'forwarding',coalesce((select forwarding_enabled from public.capture_channel_settings where company_id=c),false),'upload',coalesce((select upload_enabled from public.capture_channel_settings where company_id=c),false),'address',(select address from public.capture_forwarding_addresses a where owner_id=u and company_id=c and enabled and verified_at is not null and exists(select 1 from public.capture_channel_settings cs where cs.company_id=c and cs.forwarding_enabled and cs.capture_domain=split_part(a.address,'@',2)) limit 1),'records',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title)) from (select id,title from public.role_items where owner_id=target and company_id=c and kind='workstream' and deleted_at is null order by title limit 200)r),'[]'::jsonb),'departments',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',name)) from public.departments where company_id=c and archived_at is null),'[]'::jsonb),'contacts',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title)) from(select id,title from public.role_items where company_id=c and owner_id=target and kind='external_contact' and deleted_at is null order by title limit 200)r),'[]'::jsonb));
 end if;
 select * into s from public.captures where id=p_id and owner_id=u and company_id=c for update;
 if not found then raise insufficient_privilege;end if;
 if p_operation='attach_file' then
  if not coalesce((select upload_enabled from public.capture_channel_settings where company_id=c),false) or s.channel<>'upload' then raise insufficient_privilege;end if;
  v:=to_jsonb(c::text||'/'||u::text||'/'||s.id::text||'/original');
  if not exists(select 1 from storage.objects where bucket_id='capture-originals' and name=(v#>>'{}')) then raise exception 'The upload could not be found' using errcode='22023';end if;
  update public.captures set file_reference=v#>>'{}' where id=s.id;
 elsif p_operation='remove_file' then
  if exists(select 1 from storage.objects where bucket_id='capture-originals' and name=s.file_reference) then raise exception 'Delete the original file before removing its reference' using errcode='22023';end if;
  update public.captures set file_reference=null where id=s.id;
 elsif p_operation='bulk_record' then
  if nullif(p_data->>'record_id','') is not null and not exists(select 1 from public.role_items where id=(p_data->>'record_id')::uuid and owner_id=u and company_id=c and kind='workstream' and deleted_at is null) then raise insufficient_privilege;end if;
  for d in select * from public.capture_items where capture_id=s.id and status='pending' loop
   perform private.capture_change('edit',d.id,s.id,d.payload||jsonb_build_object('kind',d.kind,'version',d.version,'record_id',p_data->>'record_id'));
  end loop;
 elsif p_operation='confirm' then
  -- All or none. Refresh versions and pass selected IDs, never silently confirm unseen drafts.
  if jsonb_typeof(p_data->'items')<>'array' or jsonb_array_length(p_data->'items') not between 1 and 100 then raise exception 'Select drafts to confirm' using errcode='22023';end if;
  for v in select value from jsonb_array_elements(p_data->'items') loop
   perform private.capture_change('confirm',(v->>'id')::uuid,s.id,jsonb_build_object('version',v->>'version'));
  end loop;
 elsif p_operation='duplicates' then
  return coalesce((select jsonb_agg(i.id) from public.capture_items i where i.capture_id=s.id and i.status='pending' and (
    (i.kind='action' and exists(select 1 from public.actions a where a.company_id=c and a.owner_id=u and a.deleted_at is null and lower(btrim(a.title))=lower(btrim(i.payload->>'title')))) or
    (i.kind='decision' and exists(select 1 from public.decisions a where a.company_id=c and a.owner_id=u and a.deleted_at is null and lower(btrim(a.title))=lower(btrim(i.payload->>'title')))) or
    (i.kind='summary' and exists(select 1 from public.capture_summaries a where a.company_id=c and a.owner_id=u and lower(btrim(a.title))=lower(btrim(i.payload->>'title'))))
   )),'[]'::jsonb);
 else raise exception 'Unknown capture operation' using errcode='22023';end if;
 return public.capture_detail(s.id);
end$function$
;
