-- New workspaces receive the Free plan as their persisted default.
-- This runs at the database boundary, so email and OAuth signup share the same behaviour.
create or replace function private.billing_assign_default_free_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.billing_plan_choices(company_id)
  values (new.id)
  on conflict (company_id) do nothing;

  return new;
end;
$$;

revoke all on function private.billing_assign_default_free_plan() from public, anon, authenticated, service_role;

drop trigger if exists billing_assign_default_free_plan on public.companies;
create trigger billing_assign_default_free_plan
after insert on public.companies
for each row
execute function private.billing_assign_default_free_plan();

comment on function private.billing_assign_default_free_plan() is
  'Persists the default Free-plan choice for newly created workspaces. Existing subscriptions and existing workspaces are not modified.';
