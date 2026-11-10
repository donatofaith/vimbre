-- Social signup bootstrap and one-time workspace selection.
create table if not exists private.oauth_signup_pending (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '24 hours')
);
revoke all on table private.oauth_signup_pending from public, anon, authenticated;

create or replace function private.prepare_social_signup_workspace()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  provider text;
  person_name text;
begin
  provider := lower(coalesce(new.raw_app_meta_data->>'provider', ''));
  if provider not in ('google', 'custom:yahoo') then
    return new;
  end if;

  person_name := coalesce(
    nullif(btrim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data->>'name'), ''),
    nullif(btrim(concat_ws(' ',
      nullif(new.raw_user_meta_data->>'given_name', ''),
      nullif(new.raw_user_meta_data->>'family_name', '')
    )), ''),
    nullif(btrim(split_part(coalesce(new.email, ''), '@', 1)), ''),
    'Vimbre user'
  );

  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb) ||
    jsonb_build_object(
      'full_name', person_name,
      'workspace_type', 'individual',
      'company_name', person_name || '’s workspace'
    );
  return new;
end;
$function$;

create or replace function private.register_social_signup_pending()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if lower(coalesce(new.raw_app_meta_data->>'provider', '')) in ('google', 'custom:yahoo') then
    insert into private.oauth_signup_pending(user_id)
    values (new.id)
    on conflict (user_id) do update set expires_at = excluded.expires_at;
  end if;
  return new;
end;
$function$;

drop trigger if exists b_prepare_social_signup_workspace on auth.users;
create trigger b_prepare_social_signup_workspace
before insert on auth.users
for each row execute function private.prepare_social_signup_workspace();

drop trigger if exists y_register_social_signup_pending on auth.users;
create trigger y_register_social_signup_pending
after insert on auth.users
for each row execute function private.register_social_signup_pending();

create or replace function public.complete_social_signup(
  p_workspace_type text,
  p_full_name text,
  p_company_name text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_user_id uuid := auth.uid();
  current_email text;
  target_company_id uuid;
  workspace_label text;
  signup_provider text;
  pending_expires_at timestamptz;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  select lower(u.email), lower(coalesce(u.raw_app_meta_data->>'provider', ''))
    into current_email, signup_provider
  from auth.users u
  where u.id = current_user_id;

  if current_email is null or signup_provider not in ('google', 'custom:yahoo') then
    raise exception 'This setup is only available to Google and Yahoo signups';
  end if;

  if p_workspace_type is null or p_workspace_type not in ('individual', 'sole_founder', 'company') then
    raise exception 'Choose a valid workspace type';
  end if;

  if p_full_name is null or char_length(btrim(p_full_name)) not between 1 and 100 then
    raise exception 'Enter a valid name';
  end if;

  if char_length(btrim(coalesce(p_company_name, ''))) > 120 then
    raise exception 'Workspace names cannot exceed 120 characters';
  end if;

  if p_workspace_type = 'company' and char_length(btrim(coalesce(p_company_name, ''))) not between 1 and 120 then
    raise exception 'Enter a valid company name';
  end if;

  select pending.expires_at
    into pending_expires_at
  from private.oauth_signup_pending pending
  where pending.user_id = current_user_id
  for update;

  if not found or pending_expires_at <= now() then
    raise exception 'This signup setup has expired or was already completed';
  end if;

  select profile.company_id
    into target_company_id
  from public.profiles profile
  where profile.id = current_user_id and profile.email = current_email;

  if target_company_id is null or not exists (
    select 1 from public.companies company
    where company.id = target_company_id and company.created_by = current_user_id
  ) then
    raise exception 'The new workspace could not be found';
  end if;

  workspace_label := case
    when p_workspace_type = 'company' then btrim(p_company_name)
    when p_workspace_type = 'sole_founder' and nullif(btrim(coalesce(p_company_name, '')), '') is not null then btrim(p_company_name)
    else btrim(p_full_name) || '’s workspace'
  end;

  update public.profiles
  set full_name = btrim(p_full_name)
  where id = current_user_id and company_id = target_company_id;

  update public.companies
  set name = workspace_label,
      workspace_type = p_workspace_type,
      contact_email = current_email
  where id = target_company_id and created_by = current_user_id;

  delete from private.oauth_signup_pending where user_id = current_user_id;
end;
$function$;

revoke all on function public.complete_social_signup(text, text, text) from public, anon;
grant execute on function public.complete_social_signup(text, text, text) to authenticated;
revoke all on function private.prepare_social_signup_workspace() from public, anon, authenticated;
revoke all on function private.register_social_signup_pending() from public, anon, authenticated;
