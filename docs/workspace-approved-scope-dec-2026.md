# Vimbre workspace — approved scope (10 December 2026)

This brief does **not** authorize new sidebar links or a change to navigation groups.

## Fixed sidebar

- Work: My day, Capture, Records, Calendar, Chat.
- Continuity: Handovers, Cover duties, My role, Decision log.
- Insights: Ask Vimbre AI, Weekly summary.
- Manage: Team activity, Team, Knowledge risks, Integrations.

Use distinct meaningful icons at identical size and stroke weight for all destinations.

## Tab work remaining / verification

- **Records:** Notes subfolder, Add note, Word import, filters, client summary, comments, export. Existing Context notes, tab filters, Records edit action and focused export exist; a real Notes subfolder, Word import, client summary and comment system still need implementation and permission testing.
- **Capture:** Record selector at review and Meeting note type. Both have implementation in the current code; verify with user flows and real permission boundaries.
- **My day:** Record tag on tasks, Return briefing card, Decisions awaiting approval card, one Plan my day button. Existing task Record control and review cards must be regression-tested; the single-label issue was fixed in PR #129.
- **Handovers:** Handover triggers, include a Record, Return briefing and Export buttons. Return summary and PDF export exist. Trigger and Record-folder inclusion still need end-to-end checks.
- **Decision log:** status and revisit date already appear in the current page; verify permissions and persistence.
- **Team activity:** Continuity score exists; verify number calculations and access boundaries.
- **Integrations:** Calendar and leave sync; Slack and Teams. Existing provider and consent code is not evidence of end-to-end live sync; verify provider consent and supported scopes.
- **Knowledge risks:** Keep inside current page; categorise and filter real risks with no invented counts. Incremental UI build on feature branch.

## UI rules

Remove oversized hero containers across the tabs; normal-sized primary buttons; icon buttons for secondary actions with accessible labels; an 8 px spacing system; aligned responsive grids.

Keep work in small reviewed PRs. Test build, browser flows, accessibility, roles, RLS/authorisation, and production only after checks. Do not claim an untested external integration works.
