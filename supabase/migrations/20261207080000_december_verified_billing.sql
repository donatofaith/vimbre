-- Accept December attribution only from the signed Stripe subscription webhook.
ALTER TABLE private.billing_live_accounts DROP CONSTRAINT billing_live_accounts_offer_campaign_check;
ALTER TABLE private.billing_live_accounts ADD CONSTRAINT billing_live_accounts_offer_campaign_check
 CHECK (offer_campaign IS NULL OR offer_campaign IN ('cyber-monday-2026','black-friday-2026','late-december-2026'));

DO $$
DECLARE source text;
BEGIN
 source:=pg_get_functiondef('private.billing_live_backend(text,jsonb)'::regprocedure);
 IF position('''cyber-monday-2026'',''black-friday-2026''' in source)=0 THEN RAISE EXCEPTION 'Unexpected billing backend campaign mapping'; END IF;
 source:=replace(source,'''cyber-monday-2026'',''black-friday-2026''','''cyber-monday-2026'',''black-friday-2026'',''late-december-2026''');
 EXECUTE source;

 source:=pg_get_functiondef('private.billing_trial_delivery(text,uuid,text)'::regprocedure);
 IF position('''cyber-monday-2026'',''black-friday-2026''' in source)=0 THEN RAISE EXCEPTION 'Unexpected trial email campaign mapping'; END IF;
 source:=replace(source,'''cyber-monday-2026'',''black-friday-2026''','''cyber-monday-2026'',''black-friday-2026'',''late-december-2026''');
 EXECUTE source;
END$$;
