-- Delay public workspace provisioning until email confirmation.
-- Preserve existing staff/team invitation handling and social signup workspace types.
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
  invite public.invitations;
  staff_inv private.console_staff_invites;
  workspace_kind text;
begin
  -- Staff-console invitations have their own confirmation and owner checks.
  if new.raw_app_meta_data->>'console_invite_hash' is not null then
    select * into staff_inv
    from private.console_staff_invites
    where token_hash = new.raw_app_meta_data->>'console_invite_hash'
    for update;

    if not found
       or staff_inv.email <> lower(new.email)
       or staff_inv.accepted_at is not null
       or staff_inv.revoked_at is not null
       or staff_inv.expires_at <= now()
       or new.email_confirmed_at is null
       or not exists (
         select 1 from public.staff_members
         where user_id = staff_inv.created_by and active and role = 'owner'
       ) then
      raise exception 'Staff invitation is unavailable';
    end if;

    insert into public.staff_members(user_id, full_name, role)
    values(new.id, staff_inv.full_name, staff_inv.role);

    update private.console_staff_invites
    set accepted_at = now()
    where id = staff_inv.id;

    insert into public.staff_activity_log(staff_user_id, action, outcome, target_type, target_id)
    values(staff_inv.created_by, 'staff_invitation_accepted', 'allowed', 'staff', new.id);

    return new;
  end if;

  -- Team invitations retain their existing pending/invited-user behaviour.
  if new.raw_user_meta_data->>'invitation_id' is not null then
    select * into invite
    from public.invitations
    where id = (new.raw_user_meta_data->>'invitation_id')::uuid
      and email = lower(new.email)
      and status = 'pending'
      and expires_at > now()
      and invited_user_id is null;

    if not found then
      raise exception 'Invitation is unavailable';
    end if;

    perform 1 from public.companies where id = invite.company_id for update;

    select * into invite
    from public.invitations
    where id = invite.id
      and email = lower(new.email)
      and status = 'pending'
      and expires_at > now()
      and invited_user_id is null
    for update;

    if not found then
      raise exception 'Invitation is unavailable';
    end if;

    insert into public.profiles(id, company_id, full_name, email, role, department_id, active)
    values(new.id, invite.company_id, invite.full_name, lower(new.email), invite.role, invite.department_id, false);

    update public.invitations set invited_user_id = new.id where id = invite.id;
    return new;
  end if;

  -- Public signups wait here until Supabase records email confirmation.
  if new.email_confirmed_at is null then
    return new;
  end if;

  workspace_kind := coalesce(new.raw_user_meta_data->>'workspace_type', 'company');
  if workspace_kind not in ('individual', 'sole_founder', 'company') then
    raise check_violation using message = 'Choose a valid signup mode';
  end if;

  company_name := btrim(new.raw_user_meta_data->>'company_name');
  person_name := btrim(new.raw_user_meta_data->>'full_name');

  if workspace_kind = 'individual' then
    company_name := person_name || '’s workspace';
  elsif workspace_kind = 'sole_founder' and coalesce(company_name, '') = '' then
    company_name := person_name || '’s workspace';
  end if;

  if company_name is null or char_length(company_name) not between 1 and 120
     or person_name is null or char_length(person_name) not between 1 and 100
     or new.email is null then
    raise exception 'A valid company name, full name and email are required';
  end if;

  insert into public.companies(name, contact_email, created_by, workspace_type)
  values(company_name, lower(new.email), new.id, workspace_kind)
  returning id into company;

  insert into public.profiles(id, company_id, full_name, email, role)
  values(new.id, company, person_name, lower(new.email), 'hr_admin');

  return new;
end;
$$;

revoke all on function private.bootstrap_company_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_auth_user_confirmed on auth.users;

-- Provider-verified identities can be provisioned on insert.
create trigger on_auth_user_created
after insert on auth.users
for each row
when (new.email_confirmed_at is not null)
execute function private.bootstrap_company_user();

-- Email/password signups are provisioned once, on first confirmation.
create trigger on_auth_user_confirmed
after update of email_confirmed_at on auth.users
for each row
when (
  old.email_confirmed_at is null
  and new.email_confirmed_at is not null
  and new.raw_user_meta_data->>'invitation_id' is null
  and new.raw_app_meta_data->>'console_invite_hash' is null
)
execute function private.bootstrap_company_user();
