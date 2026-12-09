-- Capture review uses a separate workspace Record tag. The existing record_id in
-- proposal payload continues to mean a My role workstream.
alter table public.capture_items add column workspace_record_id uuid references public.workspace_records(id) on delete set null;

create function public.capture_workspace_record(p_capture uuid,p_items uuid[],p_record uuid)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); company uuid:=private.current_company_id();
begin
 if actor is null or company is null or not exists(
   select 1 from public.captures c where c.id=p_capture and c.company_id=company and c.owner_id=actor
 ) then raise insufficient_privilege; end if;
 if p_record is not null and not exists(
   select 1 from public.workspace_records r where r.id=p_record and r.company_id=company and r.archived_at is null
   and (r.created_by=actor or r.owner_id=actor or private.current_role()='hr_admin'
     or (private.current_role()='manager' and r.department_id=private.current_department_id())
     or exists(select 1 from public.actions a where a.record_id=r.id and a.owner_id=actor)
     or exists(select 1 from public.decisions d where d.record_id=r.id and d.owner_id=actor))
 ) then raise insufficient_privilege; end if;
 if p_items is null or cardinality(p_items) not between 1 and 100 then
   raise exception 'Choose up to 100 drafts' using errcode='22023';
 end if;
 if (select count(distinct i.id) from public.capture_items i where i.id=any(p_items)
   and i.capture_id=p_capture and i.company_id=company and i.owner_id=actor and i.status='pending')
   <> cardinality(p_items) then raise insufficient_privilege; end if;
 update public.capture_items set workspace_record_id=p_record,version=version+1
 where id=any(p_items) and capture_id=p_capture and status='pending';
end $$;
revoke all on function public.capture_workspace_record(uuid,uuid[],uuid) from public,anon;
grant execute on function public.capture_workspace_record(uuid,uuid[],uuid) to authenticated;

-- Confirmation is already transactional. Persist the selected tag on the resulting item.
create function private.apply_capture_workspace_record() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 if new.status='confirmed' and old.status is distinct from 'confirmed' and new.workspace_record_id is not null then
   if new.action_id is not null then
     update public.actions set record_id=new.workspace_record_id where id=new.action_id and company_id=new.company_id;
   elsif new.decision_id is not null then
     update public.decisions set record_id=new.workspace_record_id where id=new.decision_id and company_id=new.company_id;
   end if;
 end if;
 return new;
end $$;
create trigger capture_workspace_record_confirm after update of status on public.capture_items
 for each row execute function private.apply_capture_workspace_record();
