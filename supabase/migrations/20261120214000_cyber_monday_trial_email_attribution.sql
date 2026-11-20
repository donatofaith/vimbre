-- Stage 5: retain only the Stripe-verified Cyber Monday campaign for trial emails.
-- Additive schema; deploy only with the reviewed billing function and worker.
alter table private.billing_live_accounts
 add column if not exists campaign_id text check(campaign_id is null or campaign_id='cyber-monday-2026');

do $$
declare
 definition text;
 previous text;
 replacement text;
begin
 select pg_get_functiondef(p.oid) into definition
 from pg_proc p join pg_namespace n on p.pronamespace=n.oid
 where n.nspname='private' and p.proname='billing_live_backend';
 if definition is null then raise exception 'billing_live_backend missing';end if;
 previous:='status=p_data->>''status'',';
 replacement:='status=p_data->>''status'',campaign_id=case when p_data->>''campaign''=''cyber-monday-2026'' then ''cyber-monday-2026'' else null end,';
 if position(previous in definition)=0 then raise exception 'billing_live_backend update contract changed';end if;
 if position('campaign_id=case when p_data' in definition)>0 then
   raise exception 'billing_live_backend attribution already exists; review manually';
 end if;
 execute replace(definition,previous,replacement);
end
$$;

do $$
declare
 definition text;
 previous text;
 replacement text;
begin
 select pg_get_functiondef(p.oid) into definition
 from pg_proc p join pg_namespace n on p.pronamespace=n.oid
 where n.nspname='private' and p.proname='billing_trial_delivery';
 if definition is null then raise exception 'billing_trial_delivery missing';end if;
 previous:='''trial_ends_at'',m.trial_ends_at))';
 replacement:='''trial_ends_at'',m.trial_ends_at,''campaign'',a.campaign_id))';
 if position(previous in definition)=0 then raise exception 'billing_trial_delivery output contract changed';end if;
 if position('''campaign'',a.campaign_id' in definition)>0 then
   raise exception 'trial mail output attribution already exists; review manually';
 end if;
 execute replace(definition,previous,replacement);
end
$$;
