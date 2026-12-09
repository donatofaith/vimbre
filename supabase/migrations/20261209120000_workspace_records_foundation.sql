-- Workspace Records foundation. Existing work remains unfiled until explicitly tagged.
create table public.workspace_records (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 1 and 200),
 type text not null check (type in ('client','person','project')),
 description text not null default '' check (char_length(description)<=5000),
 created_by uuid not null,
 owner_id uuid,
 department_id uuid,
 archived_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (id,company_id),
 foreign key (created_by,company_id) references public.profiles(id,company_id),
 foreign key (owner_id,company_id) references public.profiles(id,company_id),
 foreign key (department_id,company_id) references public.departments(id,company_id)
);
create index workspace_records_company_activity on public.workspace_records(company_id,updated_at desc);
create index workspace_records_owner on public.workspace_records(owner_id) where owner_id is not null;

alter table public.actions add column record_id uuid references public.workspace_records(id) on delete set null;
alter table public.decisions add column record_id uuid references public.workspace_records(id) on delete set null;
create index actions_record_idx on public.actions(record_id) where record_id is not null;
create index decisions_record_idx on public.decisions(record_id) where record_id is not null;

alter table public.workspace_records enable row level security;
revoke all on public.workspace_records from public,anon,authenticated;
grant select,insert,update,delete on public.workspace_records to authenticated;
grant select,update(record_id) on public.actions,public.decisions to authenticated;

-- Visibility of a folder does not grant visibility of its contents: action and decision RLS still applies.
create policy workspace_records_read on public.workspace_records for select to authenticated using (
 company_id=(select private.current_company_id()) and (
 (select private.current_role())='hr_admin' or created_by=(select auth.uid()) or owner_id=(select auth.uid())
 or ((select private.current_role())='manager' and department_id is not null and department_id=(select private.current_department_id()))
 or exists(select 1 from public.actions a where a.record_id=id and a.owner_id=(select auth.uid()))
 or exists(select 1 from public.decisions d where d.record_id=id and d.owner_id=(select auth.uid()))
 )
);
create policy workspace_records_insert on public.workspace_records for insert to authenticated with check (
 company_id=(select private.current_company_id()) and created_by=(select auth.uid())
 and (owner_id is null or private.can_read_role(owner_id))
 and (department_id is null or department_id=(select private.current_department_id()) or (select private.current_role())='hr_admin')
);
create policy workspace_records_update on public.workspace_records for update to authenticated
 using(company_id=(select private.current_company_id()) and
 ((select private.current_role())='hr_admin' or created_by=(select auth.uid())
 or ((select private.current_role())='manager' and department_id=(select private.current_department_id()))))
 with check(company_id=(select private.current_company_id()) and
 ((select private.current_role())='hr_admin' or created_by=(select auth.uid())
 or ((select private.current_role())='manager' and department_id=(select private.current_department_id())))
 and (owner_id is null or private.can_read_role(owner_id))
 and (department_id is null or department_id=(select private.current_department_id()) or (select private.current_role())='hr_admin'));
create policy workspace_records_delete on public.workspace_records for delete to authenticated using(
 company_id=(select private.current_company_id()) and
 ((select private.current_role())='hr_admin' or created_by=(select auth.uid())
 or ((select private.current_role())='manager' and department_id=(select private.current_department_id())))
);

-- A tag must point to an accessible folder in the same workspace.
create function private.check_workspace_record_tag() returns trigger
 language plpgsql security invoker set search_path='' as $$
begin
 if new.record_id is not null and not exists(
  select 1 from public.workspace_records r
  where r.id=new.record_id and r.company_id=new.company_id and r.archived_at is null
 ) then raise exception 'Record is unavailable' using errcode='42501'; end if;
 return new;
end $$;
create trigger actions_workspace_record_tag before insert or update of record_id on public.actions
 for each row execute function private.check_workspace_record_tag();
create trigger decisions_workspace_record_tag before insert or update of record_id on public.decisions
 for each row execute function private.check_workspace_record_tag();

-- Never let a folder edit change its workspace or original creator.
create function private.protect_workspace_record_identity() returns trigger
 language plpgsql security invoker set search_path='' as $$
begin
 if new.company_id is distinct from old.company_id or new.created_by is distinct from old.created_by then
  raise exception 'Record identity cannot change' using errcode='42501';
 end if;
 new.updated_at=now();
 return new;
end $$;
create trigger workspace_records_identity before update on public.workspace_records
 for each row execute function private.protect_workspace_record_identity();

-- Keep folder ordering aligned with work added or moved.
create function private.touch_workspace_record_activity() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 if tg_op <> 'INSERT' and old.record_id is not null then
   update public.workspace_records set updated_at=now() where id=old.record_id;
 end if;
 if tg_op <> 'DELETE' and new.record_id is not null then
   update public.workspace_records set updated_at=now() where id=new.record_id;
 end if;
 return coalesce(new,old);
end $$;
create trigger actions_record_activity after insert or update of record_id or delete on public.actions
 for each row execute function private.touch_workspace_record_activity();
create trigger decisions_record_activity after insert or update of record_id or delete on public.decisions
 for each row execute function private.touch_workspace_record_activity();
