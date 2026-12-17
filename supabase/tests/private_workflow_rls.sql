-- Read-only security regression assertions; never modify customer rows.
do $$
declare t text;
begin
 foreach t in array array['oauth_signup_pending','console_contact_preferences','console_marketing_email_queue'] loop
  if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='private' and c.relname=t and c.relrowsecurity and not c.relforcerowsecurity) then raise exception 'Missing expected RLS configuration: %',t; end if;
  if has_table_privilege('anon',format('private.%I',t),'SELECT,INSERT,UPDATE,DELETE') or has_table_privilege('authenticated',format('private.%I',t),'SELECT,INSERT,UPDATE,DELETE') then raise exception 'Unexpected direct table grant: %',t; end if;
 end loop;
end $$;
