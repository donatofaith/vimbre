# Vimbre Marketplace foundation

## Stage 1 scope

The authenticated workspace sidebar now has a **Tools** section with two destinations:

- **Security Sentinel** — the first tool listing and its product-detail page.
- **Marketplace** — the catalogue where companies can discover add-ons.

The first catalogue entry describes Security Sentinel's intended capabilities, planned source families (Vimbre, Slack and connected email), and human-review-only response model.

## Explicit implementation boundary

This stage is a navigation and product-discovery foundation only. It does not claim that Security Sentinel's detection engine, event ingestion, OAuth integrations, activation, pricing, billing, or enforcement controls are operational. The listing says it is in development and does not offer an activation action.

No database schema, RLS policy, Supabase function, OAuth credential, billing record, customer conversation, or production deployment is changed by this stage.

## Next stages

1. Define the reusable add-on catalogue, company entitlements, activation lifecycle and tool-level permissions.
2. Build the Security Sentinel event and alert data model with tenant isolation and retention.
3. Implement Vimbre event collection and explicit company-controlled conversation-source selection.
4. Implement Slack and the approved email-provider integration.
5. Add review queues, investigations, audit history and human-approved response workflows.
6. Connect paid add-on entitlements to verified billing events.
7. Run security, tenant-isolation, integration and browser acceptance tests before any production release.

## Branch

Initial implementation branch: `feat/vimbre-marketplace-foundation`, based on the Vimbre `development` branch.
