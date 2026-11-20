# Stage 4 — Billing verification and release checklist

## Scope and ownership
- Project: Vimbre website, branch `work/stage4-billing-verification-20261120`.
- Related website PRs: #89 (sandbox coupon) and #90 (discounted subscription projections).
- Related Console work: `work/stage4-finance-verification-20261120`.
- Production must remain unchanged until the consolidated release preview and signed-off checks are complete.

## Completed verified checks
- Regression tests cover 14-day trials, price and coupon eligibility, discounted invoice amounts, failed payments, cancellation, webhook signatures and cross-subscription rejection.
- GitHub billing checks previously passed **43 website tests**; the latest branch also has a complete app quality gate that must pass.
- Vercel built the earlier billing preview successfully on 2026-11-20.
- Sandbox invoice previews previously confirmed Starter £29→£14.50, Growth £99→£49.50 and Business £249→£124.50, without live charges.

## Release blockers — must not be assumed completed
1. **Provider-driven sandbox subscription cycle:** Stripe test clock or equivalent must actually advance the synthetic 14-day-trial subscription through invoice finalization, check the first paid amount, and verify coupon duration and any missing-payment-method behavior.
2. **Webhook pipeline, sandbox:** Replay or deliver real **Stripe-signed** test events to a dedicated sandbox endpoint, verify idempotency and order of `invoice.paid`, `invoice.payment_failed`, subscription updates, and database recording. Do not replay forged live events to production.
3. **Vimbre ↔ Console consistency:** For the same synthetic case, confirm invoice customer, company, subscription, currency and discounted amounts agree, and that unverified list-price amounts do not appear as MRR.
4. **Product checkout and trial:** Test no-card sign-up, trial cancellation, paid-plan checkout, billing portal and access changes in a non-production environment.
5. **Cyber Monday release timing:** Production 50% coupon has not been created or activated. Campaign must only be enabled after the above checks and planned 30 November activation/expiry validation.
6. **Authorization:** No live environment variables, signed webhook secrets, or customer identifiers in UI or GitHub Actions artifacts.

## Stage release process
- Commit all changes to the `work/` branch, where the Vercel ignored-build rule skips previews.
- Require successful `npm run check`, targeted Vitest coverage and CI; classify any baseline failures and fix release-impacting failures.
- Only after all stage-blocking checks pass, create one reviewed release branch that permits **one final Vercel preview**.
- Complete browser checks against that exact preview, review the diff, then seek explicit production approval. Never auto-merge a billing branch.
- Publish a final Stripe activity report enumerating test-mode and live-mode coupons, promotions, sessions, subscriptions, webhook events and any created/modified objects.
