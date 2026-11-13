-- Safe post-migration checks (read only; no user tokens or task data).
SELECT count(*) active_calendar_links,
       count(*) FILTER (WHERE calendar_expires_at>now()) unexpired_calendar_links
FROM private.myday_personal_options WHERE calendar_enabled AND calendar_hash IS NOT NULL;
SELECT private.myday_calendar_feed(repeat('0',64)) IS NULL AS unknown_token_rejected;
