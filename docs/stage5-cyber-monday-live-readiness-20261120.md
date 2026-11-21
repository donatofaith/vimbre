# Cyber Monday 2026 — Production readiness record (20 November 2026)

## Approved customer journey

- Start: **30 November 2026, 00:00:00 UTC / UK GMT** (01:00 WAT, Nigeria).
- End: **1 December 2026, 00:00:00 UTC / UK GMT** (01:00 WAT, Nigeria).
- See offer → Pricing → select Starter/Growth/Business → checkout; **no public promotion code**.
- 14-day card-optional trial, then 50% off the **first paid month**; regular monthly price thereafter. If no payment method is available, the paid subscription is cancelled without a charge.
- Eligible campaign subscriptions receive the professional welcome and final-day reminder email **only** when their Stripe-verified campaign marker reaches the billing-email queue.

## Applied to production (verified)

- Migration `20261120210000_verified_cyber_monday_trial_email.sql`: campaign column, checked campaign identifier, server-authenticated billing sync mapping, queue delivery metadata and `trial_days=14`. Verified via SQL after applying.
- Supabase `billing-mail` deployed at function version **14**. Uses branded HTML/text, idempotency key, safe uncertain-delivery handling, and sender readiness probe.
- Supabase `stripe-billing` deployed at function version **24** with date-gated Cyber Monday eligibility and signed-event propagation.
- Stripe LIVE coupon: `vimbre_cyber_monday_2026_live`; `percent_off=50`, `duration=repeating`, `duration_in_months=1`, `redeem_by=1796083200`, valid=true. This is an **internal coupon ID, not a customer promo code**.
- No new live Stripe subscription or charge was created by these updates.

## Blockers discovered in production verification

1. **Brevo sender not registered.** Authorized probe to live `billing-mail` returned HTTP 503 with `ready=false`, `sender_registered=false`, `sender_active=false`, `emails_sent=0`. The address held in `VIMBRE_REMINDER_SENDER` must be added and verified in Brevo, or the environment value changed to an already-verified sender. Do not assume deliveries will work until the probe returns 200.
2. **Campaign environment variables not verified.** Current checkout requires `CYBER_MONDAY_ENABLED=true` and `CYBER_MONDAY_COUPON_ID=vimbre_cyber_monday_2026_live` in the live Supabase Edge Function environment before the date gate can open. The installed integrations do not expose a safe Edge Function secret-management action. Do not claim the offer will turn on automatically until these are verified.
3. **Controlled real Brevo delivery remains unverified.** A provider readiness probe is not an inbox-delivery test. Send to an explicitly approved recipient only after sender verification. Do not send campaign messages to actual customers as a test.
4. **Public website release and browser acceptance:** production deployment of the final frontend and manual See offer → Pricing → plan → Stripe Checkout verification remain separate from backend rollout.

## Safety

- Date gating on the server prevents applying the campaign before the start even when enabled.
- No customer-facing promotion-code object is needed.
- The Brevo `probe` sends **zero emails**.
- No Stripe, Brevo, Vault, or service-role credentials belong in versioned code, logs, HTML previews, or this document.
- Do not merge Stage 5 release or announce launch readiness until each blocker is verified.
