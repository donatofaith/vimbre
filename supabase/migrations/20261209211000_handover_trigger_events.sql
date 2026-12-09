-- Stores each external trigger once, so retries can never create duplicate handover drafts.
create table public.handover_trigger_events (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 owner_id uuid not null,
 trigger_rule_id uuid references public.handover_trigger_rules(id) on delete set null,
 trigger_type text not null check (trigger_type in ('calendar_leave','leave_system','employment_end')),
 external_event_id text not null check (char_length(external_event_id) between 1 and 1024),
 starts_on date,
 ends_on date,
 handover_id uuid,
 processed_at timestamptz,
 created_at timestamptz not null default now(),
 unique(company_id,trigger_type,external_event_id)
);
create index handover_trigger_events_pending on public.handover_trigger_events(company_id,created_at) where processed_at is null;

alter table public.handover_trigger_events enable row level security;
revoke all on public.handover_trigger_events from public,anon,authenticated;
-- Trigger events are service-owned. Workspace users cannot read calendar-derived event metadata directly.
