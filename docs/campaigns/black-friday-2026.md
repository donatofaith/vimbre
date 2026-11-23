# Black Friday 2026 — preview and release gate

Source: separate Black Friday campaign; the Cyber Monday 30 November window, coupon and eligibility are unchanged.

- Window: Monday 23 November 2026 00:00 through Friday 27 November 23:59:59.999 in Europe/London. Exclusive end: Saturday 28 November 00:00 GMT.
- Paid plans: Starter, Growth and Business, verified against the current live and sandbox Stripe catalogues. Free and Enterprise are excluded. Existing subscriptions are unchanged; new Checkout only.
- Offer: 50% off the first paid month using a separately configured coupon. As with Cyber Monday, a valid coupon must be live/test mode as appropriate, 50% repeating for one month, with redeem_by equal to 28 November 00:00 UTC. A 14-day no-card trial keeps missing_payment_method=cancel. Used trials require a card at Checkout.
- Server switches: BLACK_FRIDAY_ENABLED and BLACK_FRIDAY_COUPON_ID for live; BLACK_FRIDAY_SANDBOX_ENABLED and BLACK_FRIDAY_SANDBOX_COUPON_ID for isolated sandbox. Neither is set by this source change. A Black Friday browser preview parameter is never read by billing.
- Frontend switch: VITE_BLACK_FRIDAY_ENABLED must be set in the production Vercel environment before the release build if the live banner is approved. The reviewed preview uses ?black_friday_preview=1 on its Vercel host for display only. The existing Cyber Monday frontend switch and preview parameter are separate.
- A new migration permits Black Friday attribution from a Stripe-signed discounted subscription and allows its trial email job; it must be installed alongside the updated billing and mail Edge functions after approval. Until then, no live Black Friday checkout or email claim is valid.
- The live and sandbox Stripe accounts had no Black Friday coupon on 23 November. No coupon was created, no existing coupon was borrowed, and no live provider state was changed in this review.
- To activate after approval: create and validate a separate sandbox coupon, test the full trial, invoice finalization and payment failure lifecycle, verify signed sandbox webhooks and idempotency, then provision an approved live Black Friday coupon and secret through the provider. Apply the migration, deploy the billing and mail functions, set server and frontend switches, build once, and check actual checkout discount and READY production deployment.
- A preview marketing banner is not proof that a coupon, checkout, email delivery or provider configuration exists. No address, email or customer payment is involved in the display preview.
