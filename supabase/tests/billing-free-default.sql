-- Regression checks for automatic Free-plan assignment.
do $$
declare
  trigger_function text;
begin
  select pg_get_functiondef(p.oid)
    into trigger_function
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'private'
    and p.proname = 'billing_assign_default_free_plan';

  if trigger_function is null then
    raise exception 'billing_assign_default_free_plan function is missing';
  end if;

  if position('billing_plan_choices' in trigger_function) = 0 then
    raise exception 'default Free assignment does not persist a plan choice';
  end if;

  if not exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'companies'
      and t.tgname = 'billing_assign_default_free_plan'
      and not t.tgisinternal
  ) then
    raise exception 'companies insert trigger for default Free assignment is missing';
  end if;
end;
$$;
