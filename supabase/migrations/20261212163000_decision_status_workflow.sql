-- Expand Decision log workflow states without rewriting historical "live" or "replaced" records.
-- Legacy live displays as Agreed; legacy replaced remains Replaced (historical).
alter table public.decisions drop constraint if exists decisions_status_check;
alter table public.decisions add constraint decisions_status_check
check (status = any(array['live','replaced','reversed','proposed','agreed','revisit']::text[]));
