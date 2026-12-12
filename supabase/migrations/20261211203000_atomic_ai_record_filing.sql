-- Atomically create a user-owned Record and file approved tasks/decisions.
-- Runs with the caller's privileges: the existing row policies still apply.
create or replace function public.file_suggested_record(p_name text,p_items jsonb)
returns uuid language plpgsql security invoker set search_path='' as $function$
declare
 user_id uuid:=auth.uid();company uuid:=private.current_company_id();
 new_record_id uuid;item jsonb;kind text;item_id uuid;total integer;changed integer;
begin
 if user_id is null or company is null or not exists(
  select 1 from public.profiles where id=user_id and company_id=company and active
 ) then raise insufficient_privilege;end if;
 if p_name is null or char_length(btrim(p_name)) not between 4 and 100
 or p_items is null or jsonb_typeof(p_items)<>'array'
 or jsonb_array_length(p_items) not between 2 and 25
 then raise exception 'Invalid Record suggestion' using errcode='22023';end if;
 total:=jsonb_array_length(p_items);
 if (select count(distinct (x->>'kind')||':'||(x->>'id')) from jsonb_array_elements(p_items) x)<>total
 then raise exception 'Repeated Record item' using errcode='22023';end if;
 if exists(select 1 from public.workspace_records where company_id=company and lower(name)=lower(btrim(p_name)) and archived_at is null)
 then raise exception 'Record name already exists' using errcode='23505';end if;
 insert into public.workspace_records(company_id,name,type,description,created_by,owner_id)
 values(company,btrim(p_name),'project','',user_id,user_id) returning id into new_record_id;
 for item in select value from jsonb_array_elements(p_items) loop
  kind:=item->>'kind';
  if kind not in ('task','decision') or item->>'id' is null then
   raise exception 'Invalid Record item' using errcode='22023';end if;
  item_id:=(item->>'id')::uuid;
  if kind='task' then
   update public.actions set record_id=new_record_id
    where id=item_id and company_id=company and owner_id=user_id and record_id is null and deleted_at is null;
  else
   update public.decisions set record_id=new_record_id
    where id=item_id and company_id=company and owner_id=user_id and record_id is null and deleted_at is null;
  end if;
  get diagnostics changed=row_count;
  if changed<>1 then
    raise exception 'Record item changed or is not editable' using errcode='42501';
  end if;
 end loop;
 return new_record_id;
end;
$function$;
revoke all on function public.file_suggested_record(text,jsonb) from public,anon;
grant execute on function public.file_suggested_record(text,jsonb) to authenticated;
