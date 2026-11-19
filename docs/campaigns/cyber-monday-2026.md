# Cyber Monday 2026 — release controls

Preview-only until explicitly approved. Existing price objects and 14-day no-card trial have not been changed.

- Window: November 30, 2026 00:00 to December 1, 2026 00:00 GMT (Europe/London).
- Eligible plans: Starter, Growth, Business only. Existing subscriptions remain unchanged.
- Automatic coupon: 50% off, duration=repeating for one calendar month, redemption cutoff December 1, 2026 at 00:00 UTC.
- Stripe validation enforces live mode, percent, duration and redemption deadline.
- The one-month discount is designed to span the existing 14-day trial but no additional paid renewal. Confirm using Stripe Test Clocks before live release.
- Existing trial parameters remain: trial_period_days=14, payment_method_collection=if_required, missing_payment_method=cancel.
- No promotion is enabled without CYBER_MONDAY_ENABLED=true and CYBER_MONDAY_COUPON_ID set in the live billing function.
- The website banner is disabled without VITE_CYBER_MONDAY_ENABLED=true. Vercel previews can display a simulated visual offer with ?cyber_preview=1, but this never grants a discount.
- The normal Stripe promotion code input remains available outside the automatic Cyber Monday campaign.

## Before approving live release

1. Create and test an equivalent coupon in the Stripe sandbox using test clocks, verifying no-card trial, first paid invoice, second paid invoice and cancellation without card.
2. On approval, create a live coupon with the exact checked parameters and provide the ID only through secure billing-function environment settings.
3. Deploy Stripe billing Edge Function; verify it is healthy and checkout shows coupon without changing trial settings.
4. Enable the website campaign and verify live pricing displays match the checkout offer.
5. After Dec 1 at 00:00 UTC, the server declines new discounts automatically.

To roll back, unset both ENABLED variables and redeploy; do not delete Stripe coupons already attached to customers.