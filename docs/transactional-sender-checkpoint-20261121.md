# Transactional sender checkpoint — 21 November 2026

The website reminder and careers Edge Functions now select `hello@vimbre.com` as the sender in source. The separate `billing-mail` function already uses this address. The careers staff notification recipient remains `hellovimbre@gmail.com`; this is a destination, not a sender, and needs a separate routing decision.

Supabase currently has `BREVO_TRANSACTIONAL_KEY` configured. Its shared sender secret `VIMBRE_REMINDER_SENDER` previously resolved to `hellovimbre@gmail.com`. Do not rotate the shared key just to change the sender. Console support, marketing, staff access, and digest functions also use this key; their sender changes are reviewed in the Console repository.

Live `billing-mail` probe on 20 November returned HTTP 503 with `sender_registered=false` and `sender_active=false` for `hello@vimbre.com` from Brevo's sender API. The signed-in Brevo interface showed the sender as verified, so the configured key/account or API result still needs reconciliation. Code review cannot establish provider delivery. Keep the sender rollout from replacing existing production functions until the same key recognizes the sender and one controlled email is accepted and received. Billing reminder queue state must be checked separately.
