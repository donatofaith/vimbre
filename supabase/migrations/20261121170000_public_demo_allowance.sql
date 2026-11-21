-- Anonymous demo usage is keyed by a server-side HMAC of the gateway-supplied IP.
-- No visitor text, address or provider output is stored here.
CREATE TABLE IF NOT EXISTS private.public_demo_usage (
  utc_day date NOT NULL,
  visitor_hash text NOT NULL CHECK (visitor_hash ~ '^[0-9a-f]{64}$'),
  state text NOT NULL DEFAULT 'ready' CHECK (state IN ('ready', 'processing', 'used')),
  request_id uuid,
  lease_until timestamptz,
  attempt_window timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0,
  used_at timestamptz,
  PRIMARY KEY (utc_day, visitor_hash)
);
CREATE INDEX IF NOT EXISTS public_demo_usage_day_state ON private.public_demo_usage (utc_day, state);
ALTER TABLE private.public_demo_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.public_demo_usage FROM PUBLIC, anon, authenticated;

-- Explicitly enable only a reviewed preview origin before production approval.
CREATE TABLE IF NOT EXISTS public.public_demo_allowed_origins (
  origin text PRIMARY KEY CHECK (origin ~ '^https://[a-z0-9.-]+$')
);
ALTER TABLE public.public_demo_allowed_origins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.public_demo_allowed_origins FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_demo_allowed_origins TO service_role;

CREATE OR REPLACE FUNCTION public.public_demo_claim(p_hash text, p_request uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_day date := (now() AT TIME ZONE 'UTC')::date;
  v_row private.public_demo_usage%ROWTYPE;
  v_capacity integer;
  v_attempts integer;
BEGIN
  IF p_hash IS NULL OR p_hash !~ '^[0-9a-f]{64}$' OR p_request IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'throttled');
  END IF;
  -- Serialize the daily cap across all visitors, including concurrent requests.
  PERFORM pg_catalog.pg_advisory_xact_lock(62017, pg_catalog.hashtext(v_day::text));
  INSERT INTO private.public_demo_usage (utc_day, visitor_hash)
  VALUES (v_day, p_hash) ON CONFLICT DO NOTHING;
  SELECT * INTO v_row FROM private.public_demo_usage
    WHERE utc_day = v_day AND visitor_hash = p_hash FOR UPDATE;
  IF v_row.state = 'used' THEN RETURN jsonb_build_object('ok', false, 'code', 'used'); END IF;
  IF v_row.state = 'processing' AND v_row.lease_until > now() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'busy');
  END IF;
  v_attempts := CASE WHEN v_row.attempt_window <= now() - interval '1 minute' THEN 0 ELSE v_row.attempts END;
  IF v_attempts >= 3 THEN RETURN jsonb_build_object('ok', false, 'code', 'throttled'); END IF;
  SELECT count(*) INTO v_capacity FROM private.public_demo_usage
    WHERE utc_day = v_day AND (state = 'used' OR (state = 'processing' AND lease_until > now()));
  IF v_capacity >= 40 THEN RETURN jsonb_build_object('ok', false, 'code', 'capacity'); END IF;
  UPDATE private.public_demo_usage SET state = 'processing', request_id = p_request,
    lease_until = now() + interval '90 seconds',
    attempt_window = CASE WHEN v_row.attempt_window <= now() - interval '1 minute' THEN now() ELSE v_row.attempt_window END,
    attempts = v_attempts + 1
    WHERE utc_day = v_day AND visitor_hash = p_hash;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.public_demo_finish(p_hash text, p_request uuid, p_success boolean)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_updated integer;
BEGIN
  IF p_hash IS NULL OR p_request IS NULL OR p_success IS NULL THEN RETURN false; END IF;
  UPDATE private.public_demo_usage
  SET state = CASE WHEN p_success THEN 'used' ELSE 'ready' END,
      request_id = NULL, lease_until = NULL,
      used_at = CASE WHEN p_success THEN now() ELSE NULL END
  WHERE visitor_hash = p_hash AND request_id = p_request AND state = 'processing'
    AND utc_day = (now() AT TIME ZONE 'UTC')::date;
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated = 1;
END;
$$;

REVOKE ALL ON FUNCTION public.public_demo_claim(text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.public_demo_finish(text, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_demo_claim(text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.public_demo_finish(text, uuid, boolean) TO service_role;
