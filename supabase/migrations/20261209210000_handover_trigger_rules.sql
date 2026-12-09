-- Rules that can create handover drafts from connected leave and employment events.
create table public.handover_trigger_rules (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 trigger_type text not null check (trigger_type in ('calendar_leave','leave_system','employment_end')),
 notify_roles text[] not null default array['employee','manager']::text[]
   check (notify_roles <@ array['employee','manager','cover']::text[] and cardinality(notify_roles)>0),
 days_before integer not null default 7 check (days_before between 0 and 365),
 enabled boolean not null default false,
 created_by uuid not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(company_id,trigger_type),
 foreign key (created_by,company_id) references public.profiles(id,company_id)
);

alter table public.handover_trigger_rules enable row level security;
revoke all on public.handover_trigger_rules from public,anon,authenticated;
grant select,insert,update,delete on public.handover_trigger_rules to authenticated;

create policy handover_trigger_rules_read on public.handover_trigger_rules
 for select to authenticated using(company_id=(select private.current_company_id()));

create policy handover_trigger_rules_insert on public.handover_trigger_rules
 for insert to authenticated with check(
  company_id=(select private.current_company_id())
  and created_by=(select auth.uid())
  and (select private.current_role()) in ('hr_admin','manager')
 );

create policy handover_trigger_rules_update on public.handover_trigger_rules
 for update to authenticated
 using(company_id=(select private.current_company_id()) and (select private.current_role()) in ('hr_admin','manager'))
 with check(company_id=(select private.current_company_id()) and (select private.current_role()) in ('hr_admin','manager'));

create policy handover_trigger_rules_delete on public.handover_trigger_rules
 for delete to authenticated
 using(company_id=(select private.current_company_id()) and (select private.current_role()) in ('hr_admin','manager'));

create function private.protect_handover_trigger_rule() returns trigger
 language plpgsql security invoker set search_path='' as $$
begin
 if new.company_id is distinct from old.company_id
    or new.created_by is distinct from old.created_by
    or new.trigger_type is distinct from old.trigger_type then
  raise exception 'Trigger identity cannot change' using errcode='42501';
 end if;
 new.updated_at=now();
 return new;
end $$;

create trigger handover_trigger_rule_identity
 before update on public.handover_trigger_rules
 for each row execute function private.protect_handover_trigger_rule();
