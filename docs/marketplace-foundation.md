# Vimbre Marketplace foundation

## Current foundation

The public website and authenticated workspace share one catalogue in `src/features/marketplace/registry.ts`. Security Sentinel is the first listing. Its catalogue data drives the public Marketplace, public detail page, workspace catalogue, workspace detail page and Marketplace navigation entries.

The workspace sidebar has one **Marketplace** parent. Security Sentinel is nested under it and is visible only to workspace admins. The public header dropdown also reads its tool links from the registry.

## Security Sentinel scope

Sentinel is in development and cannot be activated. It is intended to flag suspicious payment-detail changes, urgent payment requests, impersonation, phishing links and requests for sensitive credentials or files. Each alert is intended to include supporting evidence and an explanation for an authorised reviewer.

Planned sources are Vimbre conversations, Slack and Outlook. Other email providers are not decided.

Sentinel is alert-only. It will not send messages, block people, move money or delete anything. A human reviewer decides what happens. Vimbre staff must not be able to view customer alerts or message content.

## Explicit implementation boundary

This work is a navigation and product-discovery foundation only. It does not implement message ingestion, threat detection, alert storage, review queues, OAuth connections, activation, billing or entitlements. No database schema, RLS policy, Supabase function, OAuth credential, billing record or customer conversation is changed.

Marketplace access is restricted in the app route and sidebar to profiles whose role is `hr_admin`. This is navigation access only; future tool data and actions still require server-side authorization before implementation.

## Next stages

1. Confirm who may review Sentinel alert evidence and how employees are informed before building detection or review screens.
2. Design tenant-isolated alert, evidence, review and audit data structures.
3. Define the Vimbre conversation sources an admin may explicitly select.
4. Implement collection and detection only after the access and employee-notice decisions are approved.
5. Add Slack and Outlook integrations with explicit source permissions.
6. Add review workflows and human-approved responses.
7. Implement add-on activation and access grants only after owner approval; do not apply migrations without that approval.
8. Run tenant-isolation, security, integration and browser acceptance tests before any production release.

## Branch and release boundary

Work remains on `feat/vimbre-marketplace-foundation`, based on `development`. Keep the pull request in draft. Preview only; do not merge or deploy to production without explicit approval.
