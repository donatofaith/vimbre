# Cyber Monday preview billing origin — 21 November 2026

## Observed on the production build

- Website deployment `f1071b3` is READY. Its exact Vercel host is `vimbre-g8wcx0byd-donato-faiths-projects.vercel.app`.
- On that host, `?cyber_preview=1` shows the offer. An existing account signed in with email/password and returned to `/app?cyber_preview=1` on the same host. The workspace offer notice remained visible. Its See offer link returned to preview pricing; Starter displayed £14.50 for the first paid month in display-only preview.
- The signed-in Starter link opened `/app/billing?plan=starter` but billing status failed with “Billing could not be loaded. Please try again.” A retry failed identically. The live `stripe-billing` v26 source admits only the production domains and localhost in its Origin allowlist. The exact Vercel host is absent, so the browser cannot call billing from that host.
- The authenticated Billing plan cards and review use the regular catalog prices; they do not yet show the campaign first-month amount. Stripe Checkout is the source of the actual charge, but the in-app review needs to show the verified offer when live.
- The Supabase Auth callback allowlist contains the exact preview host callback. This resolved the earlier password-login redirect in the observed session. OAuth and email-link round trips remain untested.

## Launch configuration observed

- Vercel production `VITE_CYBER_MONDAY_ENABLED` is `true`, set before the READY build.
- Supabase Edge Secrets hashes match `CYBER_MONDAY_ENABLED=true` and `CYBER_MONDAY_COUPON_ID=vimbre_cyber_monday_2026_live`. No secret value was read.
- The live Stripe coupon exists, is valid, has 50% off one month, and ends redemption at 1 December 2026 00:00 UTC. It has no redemptions at this checkpoint.
- The server accepts campaign checkout only from 30 November 00:00 UTC up to 1 December 00:00 UTC, for Starter, Growth and Business. Preview display does not enable a discount.
- `billing-mail` v18 and `stripe-billing` v26 are active; the trial reminder cron is active every minute. The mail queue has no jobs at this checkpoint. These facts do not establish Brevo sender readiness or inbox delivery.

## Deployed fix and remaining release checks

This branch adds only the exact Vercel build origin to the billing function allowlist, plus tests for that origin and rejection of unrelated Vercel hosts. No customer role or metadata grants billing access: the existing user JWT, confirmed email and owner checks remain.

After explicit owner approval, the exact reviewed bundle replaced `stripe-billing` v26 with v27. A signed-in preview browser retried Billing status successfully, showed the Free account summary and loaded Starter, Growth and Business plan choices. No Checkout session or real charge was initiated. Full `npm run check` and Vitest were not run because a local authenticated repository checkout is unavailable and GitHub Actions quota is exhausted.

The preview Billing status is verified; a complete Checkout and subscription lifecycle is not. The Billing plan cards still show regular catalog prices, so a verified first-month offer price should be shown in the in-app review during the live window. Separately confirm Brevo sender registration and controlled inbox delivery, and complete a sandbox trial-to-invoice cycle. No real customer email or charge was triggered in this review.
