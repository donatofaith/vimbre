# Stage 4 Stripe integration — change audit (20 November 2026)

This document records verified provider operations separately from code changes, simulations and outstanding acceptance tests.

## Actual Stripe sandbox operations performed

| Type | Mode | Verified outcome |
| --- | --- | --- |
| Cyber Monday coupon creation | **Sandbox only** | Created `vimbre_cyber_monday_2026_sandbox`, 50% off, repeating one month, redeemable through the end of 30 November 2026 UTC. |
| Invoice price previews | **Sandbox only** | Confirmed Starter £29→£14.50, Growth £99→£49.50, Business £249→£124.50. These previews did not create charges. |
| Synthetic test clock | **Sandbox only** | Created a clock for trial-to-paid verification, attached to a synthetic QA customer. |
| Synthetic subscription | **Sandbox only** | Created a Starter subscription with a 14-day trial, attached coupon, `send_invoice` collection, and no real customer payment method. |
| Synthetic trial end | **Sandbox only** | Explicitly ended the synthetic trial early using Stripe's subscription update API (`trial_end=now`). This is an accelerated test, **not** a successful 14-day test-clock advance. |
| Generated post-trial invoice | **Sandbox only** | Stripe created a **draft invoice** with £29 subtotal, £14.50 discount and £14.50 total; £0 paid. The invoice's `auto_advance` setting is true, but finalization has not been observed. |

Internal sandbox identifiers for debugging (not passwords): subscription `sub_1UdW0Q37hPqNQsXz4KkMTeyc`; generated invoice `in_1UdwtE37hPqNQsXz6nSwUBxy`. These are not live objects.

## Code changes in review — not production deployed

- Cyber Monday checkout handles sandbox-only coupon simulation with explicit server-side flags, while live campaign dates remain constrained.
- Subscription-level and item-level discounts no longer create full-list-price verified MRR projections. Discounted subscription revenue is flagged for review until effective recurring revenue is computed.
- Invoice projections preserve actual `amount_due` and `amount_paid`, including unpaid invoices and discounted totals.
- The Console standalone webhook validates invoice ownership, subscription, customer, currency and amount, and refuses incorrect cross-subscription relationships.
- Signed webhook handling has unit and real-HMAC verification coverage. The connected Stripe account's **live webhook destination** is the Vimbre billing function, not the standalone Console webhook.
- GitHub quality checks run on dedicated `work/` branches; intermediate Vercel deployments are skipped.

## Live Stripe account

- **No live campaign coupon has been created** as part of this work.
- **No new live subscriptions, payments, or charges were created** as part of this work.
- At last audited provider lookup, there were zero live subscriptions in the connected Vimbre Stripe account.
- The live Stripe webhook endpoint remains configured and enabled; endpoint health and full delivery acknowledgements have not been end-to-end tested for this release.

## Checks that must remain explicitly outstanding

1. Observe a Stripe **finalized** trial-to-paid invoice, with first paid invoice correctness and any follow-up invoice/coupon expiry checked using actual provider lifecycle timing.
2. Deliver actual Stripe-signed **sandbox** webhook events to an isolated non-production endpoint and confirm idempotency, retries and data consistency at the database layer.
3. Test a full user no-card signup → checkout → trial → billed or cancelled flow in an isolated environment.
4. Verify real Owner/Finance user MFA and accounting read/write restrictions on the consolidated release preview; mocked tests alone are insufficient.
5. Confirm that the Cyber Monday promotion is enabled only on the approved 30 November 2026 window, with a live coupon created only after launch approval.

Do not describe Stage 4 as production-ready until those checks have explicit passing evidence. In particular, a valid invoice **draft** or a CI-green test suite does not establish successful payment collection.

## Release controls

We will create one Vercel preview after the entire stage and all release-blocking checks are satisfied. A production merge or activation requires explicit user approval and a separate, verified deployment record. Use scoped conventional commit messages reflecting the implementation, not conversational instructions.
