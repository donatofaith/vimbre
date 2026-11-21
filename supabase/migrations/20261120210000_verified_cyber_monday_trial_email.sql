-- Stage 5: Derive transactional Cyber Monday mail eligibility from signed Stripe webhooks.
-- Email campaign status is NEVER accepted from a browser form or arbitrary user metadata.
-- Apply alongside the updated stripe-billing function, after staging verification.
ALTER TABLE private.billing_live_accounts ADD COLUMN IF NOT EXISTS offer_campaign text;
DO $$
BEGIN
 IF NOT EXISTS (
  SELECT 1 FROM pg_constraint
  WHERE conrelid='private.billing_live_accounts'::regclass
    AND conname='billing_live_accounts_offer_campaign_check'
 ) THEN
  ALTER TABLE private.billing_live_accounts
   ADD CONSTRAINT billing_live_accounts_offer_campaign_check
   CHECK (offer_campaign IS NULL OR offer_campaign = 'cyber-monday-2026');
 END IF;
END $$;
-- Existing accounts retain NULL (standard offer) unless a verified webhook supplies a campaign.
CREATE OR REPLACE FUNCTION private.billing_live_backend(p_operation text, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare member public.profiles; account private.billing_live_accounts; company_name text; target uuid; incoming timestamptz;
begin
 if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>20000 then raise invalid_parameter_value;end if;
 if p_operation='event' then
   if coalesce(p_data->>'stripe_account','')<>'acct_1UUpbY4AwSci2kG6' or not coalesce((p_data->>'livemode')::boolean,false) then raise insufficient_privilege;end if;
   select * into account from private.billing_live_accounts where customer_id=p_data->>'customer_id' for update;
   if not found then return '{"ignored":true}'::jsonb;end if;
   if exists(select 1 from private.billing_live_events where event_id=p_data->>'event_id') then return '{"duplicate":true}'::jsonb;end if;
   incoming:=(p_data->>'synced_at')::timestamptz;
   if incoming is null or incoming>now()+interval '1 minute' then raise invalid_parameter_value;end if;
   if coalesce(p_data->>'status','') not in('incomplete','incomplete_expired','trialing','active','past_due','canceled','unpaid','paused') then raise invalid_parameter_value;end if;
   if p_data->>'price_id' not in('price_1UVUXb4AwSci2kG6vvor5nsm','price_1UVUXg4AwSci2kG6AX2jfzEK','price_1UVUXm4AwSci2kG6lxKPqCNa') then raise invalid_parameter_value;end if;
   if account.subscription_id is not null and account.subscription_id<>p_data->>'subscription_id' and account.status not in('canceled','incomplete_expired','unsubscribed') then raise check_violation using message='Subscription conflict';end if;
   if account.synced_at is null or incoming>account.synced_at then
     update private.billing_live_accounts set subscription_id=p_data->>'subscription_id',price_id=p_data->>'price_id',status=p_data->>'status',offer_campaign=case when p_data->>'campaign'='cyber-monday-2026' then 'cyber-monday-2026' else null end,
       trial_consumed=trial_consumed or nullif(p_data->>'trial_started_at','') is not null,trial_started_at=coalesce(nullif(p_data->>'trial_started_at','')::timestamptz,trial_started_at),trial_ends_at=coalesce(nullif(p_data->>'trial_ends_at','')::timestamptz,trial_ends_at),period_ends_at=nullif(p_data->>'period_ends_at','')::timestamptz,cancel_at_period_end=coalesce((p_data->>'cancel_at_period_end')::boolean,false),synced_at=incoming,updated_at=now()
       where company_id=account.company_id;
   end if;
   insert into private.billing_live_events(event_id,customer_id,event_type) values(p_data->>'event_id',account.customer_id,p_data->>'event_type');
   return '{"ok":true}'::jsonb;
 end if;
 target:=nullif(p_data->>'user_id','')::uuid;
 select p.* into member from public.profiles p join public.companies c on c.id=p.company_id and c.created_by=p.id where p.id=target and p.active and p.role='hr_admin';
 if not found then raise insufficient_privilege;end if;
 select name into company_name from public.companies where id=member.company_id;
 insert into private.billing_live_accounts(company_id) values(member.company_id) on conflict(company_id) do nothing;
 select * into account from private.billing_live_accounts where company_id=member.company_id for update;
 if p_operation='bind_customer' then
   if coalesce(p_data->>'customer_id','') !~ '^cus_[A-Za-z0-9]+$' then raise invalid_parameter_value;end if;
   if account.customer_id is not null and account.customer_id<>p_data->>'customer_id' then raise check_violation;end if;
   update private.billing_live_accounts set customer_id=p_data->>'customer_id' where company_id=member.company_id returning * into account;
 elsif p_operation='checkout_claim' then
   if p_data->>'plan' not in('starter','growth','business') then raise invalid_parameter_value;end if;
   if account.checkout_lock_until>now() then
     if account.checkout_plan<>p_data->>'plan' then raise check_violation using message='A checkout is already in progress';end if;
   else
     update private.billing_live_accounts set checkout_token=gen_random_uuid(),checkout_lock_until=now()+interval '24 hours',checkout_plan=p_data->>'plan' where company_id=member.company_id returning * into account;
   end if;
 elsif p_operation<>'context' then raise invalid_parameter_value;
 end if;
 return to_jsonb(account)||jsonb_build_object('company_name',company_name,'sandbox',false,'trial_days',14,'members',(select count(*) from public.profiles where company_id=member.company_id and active));
end$function$;

-- A trial reminder may advertise 50% only if the server-verified live billing account
-- contains the official campaign identifier. No plan/price can be supplied by the client.
CREATE OR REPLACE FUNCTION private.billing_trial_delivery(p_action text, p_id uuid DEFAULT NULL::uuid, p_state text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare jobs jsonb;
begin
 if p_action='finish' then
  if p_state not in('sent','failed','uncertain','rejected') then raise invalid_parameter_value;end if;
  update private.billing_trial_mail set state=p_state,sent_at=case when p_state='sent' then now() else null end where id=p_id and state='sending';
  return '{"ok":true}'::jsonb;
 elsif p_action<>'claim' then raise invalid_parameter_value;end if;
 insert into private.billing_trial_mail(company_id,subscription_id,trial_ends_at,kind,due_at)
 select a.company_id,a.subscription_id,a.trial_ends_at,k.kind,case when k.kind='ending' then a.trial_ends_at-interval '24 hours' else now() end
 from private.billing_live_accounts a cross join(values('started'),('ending')) k(kind)
 where a.status='trialing' and a.subscription_id is not null and a.trial_ends_at>now() and not a.cancel_at_period_end
 on conflict(subscription_id,trial_ends_at,kind) do nothing;
 -- Do not repeat an ambiguous/crashed send: provider acceptance may have happened.
 update private.billing_trial_mail set state='uncertain' where state='sending' and claimed_at<now()-interval '30 minutes';
 with picked as(select m.id from private.billing_trial_mail m join private.billing_live_accounts a on a.company_id=m.company_id and a.subscription_id=m.subscription_id
 where m.state in('queued','failed') and m.attempts<3 and m.due_at<=now() and (m.claimed_at is null or m.claimed_at<now()-interval '5 minutes')
 and a.status='trialing' and a.trial_ends_at=m.trial_ends_at and a.trial_ends_at>now() and not a.cancel_at_period_end
 order by m.due_at limit 20 for update of m skip locked), claimed as(
 update private.billing_trial_mail set state='sending',attempts=attempts+1,claimed_at=now() where id in(select id from picked) returning *)
 select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'email',p.email,'name',p.full_name,'kind',m.kind,
 'plan',case a.price_id when 'price_1UVUXb4AwSci2kG6vvor5nsm' then 'Starter' when 'price_1UVUXg4AwSci2kG6AX2jfzEK' then 'Growth' when 'price_1UVUXm4AwSci2kG6lxKPqCNa' then 'Business' end,
 'amount',case a.price_id when 'price_1UVUXb4AwSci2kG6vvor5nsm' then 29 when 'price_1UVUXg4AwSci2kG6AX2jfzEK' then 99 when 'price_1UVUXm4AwSci2kG6lxKPqCNa' then 249 end,
 'trial_ends_at',m.trial_ends_at,'campaign',case when a.offer_campaign='cyber-monday-2026' then a.offer_campaign else null end)),'[]'::jsonb) into jobs
 from claimed m join private.billing_live_accounts a on a.company_id=m.company_id join public.companies c on c.id=m.company_id join public.profiles p on p.id=c.created_by and p.active;
 return jobs;
end$function$;
