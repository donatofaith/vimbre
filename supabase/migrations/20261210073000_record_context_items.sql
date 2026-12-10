create table if not exists public.record_context_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  record_id uuid references public.workspace_records(id) on delete set null,
  author_id uuid not null references public.profiles(id) on delete restrict,
  department_id uuid references public.departments(id) on delete set null,
  body text not null check (char_length(body) between 1 and 10000),
  source_kind text not null default 'manual' check (source_kind in ('manual','capture','summary','conversation')),
  source_url text,
  is_private boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists record_context_items_record_created_idx on public.record_context_items(record_id, created_at desc);
create index if not exists record_context_items_company_idx on public.record_context_items(company_id);
alter table public.record_context_items enable row level security;
grant select, insert, update, delete on public.record_context_items to authenticated;
create policy "record_context_read" on public.record_context_items for select to authenticated using (
  company_id = (select private.current_company_id())
  and (
    author_id = (select auth.uid())
    or (
      not is_private and (
        (select private.current_role()) = 'hr_admin'
        or (department_id is not null and department_id = (select private.current_department_id()))
        or exists (select 1 from public.workspace_records r where r.id = record_id and r.owner_id = (select auth.uid()))
        or exists (select 1 from public.actions a where a.record_id = record_id and a.owner_id = (select auth.uid()) and a.deleted_at is null)
        or exists (select 1 from public.decisions d where d.record_id = record_id and d.owner_id = (select auth.uid()) and d.deleted_at is null)
      )
    )
  )
);
create policy "record_context_insert" on public.record_context_items for insert to authenticated with check (
  company_id = (select private.current_company_id())
  and author_id = (select auth.uid())
  and (department_id is null or department_id = (select private.current_department_id()) or (select private.current_role()) = 'hr_admin')
);
create policy "record_context_update" on public.record_context_items for update to authenticated using (
  company_id = (select private.current_company_id())
  and (author_id = (select auth.uid()) or (select private.current_role()) = 'hr_admin')
) with check (
  company_id = (select private.current_company_id())
  and (author_id = (select auth.uid()) or (select private.current_role()) = 'hr_admin')
  and (department_id is null or department_id = (select private.current_department_id()) or (select private.current_role()) = 'hr_admin')
);
create policy "record_context_delete" on public.record_context_items for delete to authenticated using (
  company_id = (select private.current_company_id())
  and (author_id = (select auth.uid()) or (select private.current_role()) = 'hr_admin')
);