-- Time-limit private My Day calendar capability URLs without disrupting
-- existing calendar subscriptions immediately. Issuing a replacement URL
-- invalidates the old URL. Every new URL expires 180 days after creation.
ALTER TABLE private.myday_personal_options
 ADD COLUMN IF NOT EXISTS calendar_expires_at timestamptz;
UPDATE private.myday_personal_options
 SET calendar_expires_at = now() + interval '180 days'
 WHERE calendar_enabled AND calendar_hash IS NOT NULL
   AND calendar_expires_at IS NULL;

CREATE OR REPLACE FUNCTION private.myday_set_calendar_expiry()
RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  IF NOT NEW.calendar_enabled OR NEW.calendar_hash IS NULL THEN
    NEW.calendar_expires_at := NULL;
  ELSIF TG_OP = 'INSERT' THEN
    NEW.calendar_expires_at := now() + interval '180 days';
  ELSIF NEW.calendar_hash IS DISTINCT FROM OLD.calendar_hash
      OR NOT OLD.calendar_enabled THEN
    NEW.calendar_expires_at := now() + interval '180 days';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS myday_set_calendar_expiry
 ON private.myday_personal_options;
CREATE TRIGGER myday_set_calendar_expiry
 BEFORE INSERT OR UPDATE OF calendar_hash, calendar_enabled
 ON private.myday_personal_options
 FOR EACH ROW EXECUTE FUNCTION private.myday_set_calendar_expiry();

-- Retains all existing capability checks. A missing, revoked, expired,
-- inactive-user, or invalid token yields no feed data.
CREATE OR REPLACE FUNCTION private.myday_calendar_feed(p_token text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
DECLARE member public.profiles;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' THEN
    RETURN NULL;
  END IF;
  SELECT p.* INTO member
    FROM private.myday_personal_options o
    JOIN public.profiles p ON p.id=o.owner_id
      AND p.company_id=o.company_id AND p.active
   WHERE o.calendar_hash=encode(extensions.digest(p_token,'sha256'),'hex')
     AND o.calendar_enabled AND o.calendar_expires_at>now();
  IF NOT FOUND OR NOT private.myday_enabled(member.company_id,'calendar') THEN
    RETURN NULL;
  END IF;
  RETURN jsonb_build_object('tasks',COALESCE((
     SELECT jsonb_agg(to_jsonb(q)) FROM (
        SELECT id,title,due_date,due_time,due_at,time_needed_minutes,updated_at
        FROM public.actions
        WHERE owner_id=member.id AND company_id=member.company_id
          AND deleted_at IS NULL AND purged_at IS NULL AND missed_at IS NULL
          AND status<>'done'
        ORDER BY due_at NULLS LAST,id LIMIT 2000
     ) q), '[]'::jsonb));
END $$;

-- Never expose expiry state or token hashes to untrusted roles.
REVOKE ALL ON FUNCTION private.myday_set_calendar_expiry() FROM PUBLIC, anon, authenticated;
DO $verify$
BEGIN
 IF EXISTS (
  SELECT 1 FROM private.myday_personal_options
   WHERE calendar_enabled AND calendar_hash IS NOT NULL
   AND (calendar_expires_at IS NULL OR calendar_expires_at<=now())
 ) THEN RAISE EXCEPTION 'Active calendar feeds must have future expiry'; END IF;
END $verify$;
