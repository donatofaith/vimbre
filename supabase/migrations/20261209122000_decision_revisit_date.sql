-- Keep the existing live/replaced/reversed decision states and add an optional reminder to revisit.
alter table public.decisions add column revisit_on date;
create index decisions_revisit_on_idx on public.decisions(owner_id,revisit_on) where revisit_on is not null and deleted_at is null;
