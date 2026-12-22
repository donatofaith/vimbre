-- Provision a personal workspace only after the auth user has a confirmed email.
-- Existing profiles/workspaces are left untouched.
create or replace function private.bootstrap_company_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  company uuid;
  company_name text;
  person_name text;
begin
  -- Email/password signups are inserted before confirmation. Do nothing until
  -- Supabase records email_confirmed_at.
  if new.email_confirmed_at is null then
    return new;
  end if;

  -- A confirmation update can be retried; never provision a second workspace.
  if exists (select 1 from public.profiles where id = new.id) then
    return new;
  end if;

  company_name := btrim(new.raw_user_meta_data->>'company_name');
  person_name := btrim(new.raw_user_meta_data->>'full_name');

  if company_name is null or char_length(company_name) not between 1 and 120
     or person_name is null or char_length(person_name) not between 1 and 100
     or new.email is null then
    raise exception 'A valid company name, full name and email are required';
  end if;

  insert into public.companies(name, contact_email, created_by)
  values (company_name, lower(new.email), new.id)
  returning id into company;

  insert into public.profiles(id, company_id, full_name, email, role)
  values (new.id, company, person_name, lower(new.email), 'hr_admin');

  return new;
end;
$$;

revoke all on function private.bootstrap_company_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_auth_user_confirmed on auth.users;

-- Providers that return an already-verified email are provisioned on insert.
create trigger on_auth_user_created
after insert on auth.users
for each row
when (new.email_confirmed_at is not null)
execute function private.bootstrap_company_user();

-- Email/password signups are provisioned only when confirmation is recorded.
create trigger on_auth_user_confirmed
after update of email_confirmed_at on auth.users
for each row
when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function private.bootstrap_company_user();
