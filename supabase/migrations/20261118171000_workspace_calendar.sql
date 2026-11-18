-- Stage 3: calendar view of dated work and explicitly scheduled meetings.
CREATE TABLE private.calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK(kind IN ('meeting','followup')),
  title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 180),
  details text NOT NULL DEFAULT '' CHECK(length(details)<=3000),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  remind_minutes integer CHECK(remind_minutes IN (0,15,60,1440)),
  decision_id uuid REFERENCES public.decisions(id) ON DELETE SET NULL,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT calendar_event_valid_range CHECK(ends_at>starts_at AND ends_at<=starts_at+interval '24 hours')
);
CREATE INDEX calendar_events_owner_date_idx ON private.calendar_events(company_id,owner_id,starts_at) WHERE cancelled_at IS NULL;
ALTER TABLE private.calendar_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.calendar_events FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE private.calendar_attendees (
  event_id uuid NOT NULL REFERENCES private.calendar_events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'invited' CHECK(status IN ('invited','accepted','declined')),
  responded_at timestamptz,
  PRIMARY KEY(event_id,user_id)
);
CREATE INDEX calendar_attendees_user_idx ON private.calendar_attendees(user_id,event_id);
ALTER TABLE private.calendar_attendees ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.calendar_attendees FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE private.calendar_reminder_receipts (
  event_id uuid NOT NULL REFERENCES private.calendar_events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scheduled_at timestamptz NOT NULL,
  reminder_minutes integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(event_id,user_id,scheduled_at,reminder_minutes)
);
ALTER TABLE private.calendar_reminder_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.calendar_reminder_receipts FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.calendar_workspace(p_operation text,p_event uuid,p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
  u uuid:=auth.uid(); c uuid:=private.current_company_id(); e private.calendar_events;
  start_day date; end_day date; zone text; invitees uuid[]; dt_start timestamptz; dt_end timestamptz;
  owner_decision uuid; kinds text[]:=ARRAY['meeting','followup']; a uuid; response jsonb; new_title text;
BEGIN
  IF u IS NULL OR c IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id=u AND company_id=c AND active
  ) THEN RAISE insufficient_privilege USING MESSAGE='Sign in to your workspace'; END IF;
  IF p_data IS NULL OR jsonb_typeof(p_data)<>'object' OR octet_length(p_data::text)>18000 THEN
    RAISE EXCEPTION 'Invalid calendar data' USING ERRCODE='22023'; END IF;
  SELECT coalesce(nullif(timezone,''),'UTC') INTO zone FROM public.work_preferences WHERE owner_id=u;
  zone:=coalesce(zone,'UTC');
  IF p_operation='list' THEN
    start_day:=coalesce(nullif(p_data->>'from','')::date,(now() AT TIME ZONE zone)::date);
    end_day:=coalesce(nullif(p_data->>'to','')::date,start_day+35);
    IF end_day<start_day OR end_day>start_day+62 THEN
      RAISE EXCEPTION 'Choose a calendar range of up to 63 days' USING ERRCODE='22023'; END IF;
    RETURN jsonb_build_object('timezone',zone,'from',start_day,'to',end_day,
      'events',coalesce((
        SELECT jsonb_agg(to_jsonb(t) ORDER BY t.starts_at,t.id) FROM (
          SELECT ev.id,ev.title,ev.kind,ev.details,ev.starts_at,ev.ends_at,ev.remind_minutes,
                 ev.owner_id,ev.decision_id,ev.owner_id=u AS mine,
                 CASE WHEN ev.owner_id=u THEN 'organizer' ELSE coalesce(att.status,'invited') END AS participation,
                 coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',p.full_name,'status',at2.status)
                   ORDER BY p.full_name) FROM private.calendar_attendees at2
                   JOIN public.profiles p ON p.id=at2.user_id WHERE at2.event_id=ev.id),'[]'::jsonb) attendees
          FROM private.calendar_events ev
          LEFT JOIN private.calendar_attendees att ON att.event_id=ev.id AND att.user_id=u
          WHERE ev.company_id=c AND ev.cancelled_at IS NULL
            AND (ev.owner_id=u OR (att.user_id=u AND att.status<>'declined'))
            AND (ev.starts_at AT TIME ZONE zone)::date BETWEEN start_day AND end_day
          ORDER BY ev.starts_at,ev.id LIMIT 500
        ) t
      ),'[]'::jsonb),
      'tasks',coalesce((
        SELECT jsonb_agg(to_jsonb(t) ORDER BY t.due_date,t.id) FROM (
          SELECT id,title,due_date,due_time,status,source_kind
          FROM public.actions WHERE owner_id=u AND company_id=c AND deleted_at IS NULL
            AND due_date BETWEEN start_day AND end_day
          ORDER BY due_date,id LIMIT 500
        )t
      ),'[]'::jsonb),
      'handovers',coalesce((
        SELECT jsonb_agg(to_jsonb(h) ORDER BY h.starts_on,h.id) FROM (
          SELECT id,title,starts_on,ends_on,status
          FROM public.work_handovers WHERE company_id=c AND deleted_at IS NULL
            AND (owner_id=u OR cover_id=u)
            AND starts_on<=end_day AND ends_on>=start_day
            AND status NOT IN ('draft','cancelled')
          ORDER BY starts_on,id LIMIT 100
        ) h
      ),'[]'::jsonb));
  ELSIF p_operation='people' THEN
    RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'name',full_name)
      ORDER BY full_name) FROM public.profiles
      WHERE company_id=c AND active AND id<>u),'[]'::jsonb);
  ELSIF p_operation='decisions' THEN
    RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'title',title)
      ORDER BY created_at DESC) FROM (
        SELECT id,title,created_at FROM public.decisions
        WHERE owner_id=u AND company_id=c AND deleted_at IS NULL AND status='live'
        ORDER BY created_at DESC LIMIT 100
      ) d),'[]'::jsonb);
  ELSIF p_operation IN ('create','update') THEN
    IF p_operation='update' THEN
      SELECT * INTO e FROM private.calendar_events
       WHERE id=p_event AND owner_id=u AND company_id=c AND cancelled_at IS NULL FOR UPDATE;
      IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
    END IF;
    new_title:=btrim(coalesce(p_data->>'title',''));
    IF length(new_title) NOT BETWEEN 1 AND 180
       OR length(coalesce(p_data->>'details',''))>3000
       OR NOT coalesce(p_data->>'kind','')=ANY(kinds)
       OR coalesce(p_data->>'remind_minutes','') !~ '^(0|15|60|1440)$'
    THEN RAISE EXCEPTION 'Check the meeting details' USING ERRCODE='22023'; END IF;
    dt_start:=(p_data->>'starts_at')::timestamptz;
    dt_end:=(p_data->>'ends_at')::timestamptz;
    IF dt_start IS NULL OR dt_end IS NULL OR dt_end<=dt_start
       OR dt_end>dt_start+interval '24 hours'
       OR dt_start<now()-interval '365 days' OR dt_start>now()+interval '3 years'
    THEN RAISE EXCEPTION 'Choose a valid calendar date and time' USING ERRCODE='22023'; END IF;
    owner_decision:=nullif(p_data->>'decision_id','')::uuid;
    IF owner_decision IS NOT NULL AND NOT EXISTS(
      SELECT 1 FROM public.decisions
      WHERE id=owner_decision AND owner_id=u AND company_id=c
       AND deleted_at IS NULL AND status='live')
    THEN RAISE insufficient_privilege USING MESSAGE='Decision not available'; END IF;
    IF jsonb_typeof(p_data->'attendees')<>'array'
       OR jsonb_array_length(p_data->'attendees')>30
    THEN RAISE EXCEPTION 'Select up to 30 participants' USING ERRCODE='22023'; END IF;
    SELECT coalesce(array_agg(DISTINCT value::uuid),'{}'::uuid[]) INTO invitees
    FROM jsonb_array_elements_text(p_data->'attendees');
    IF u=ANY(invitees) OR EXISTS(
      SELECT 1 FROM unnest(invitees) attendee
      WHERE NOT EXISTS(SELECT 1 FROM public.profiles p
       WHERE p.id=attendee AND p.company_id=c AND p.active)
    ) THEN RAISE insufficient_privilege USING MESSAGE='Participant not available'; END IF;
    IF p_operation='create' THEN
      INSERT INTO private.calendar_events
        (company_id,owner_id,kind,title,details,starts_at,ends_at,remind_minutes,decision_id)
      VALUES(c,u,p_data->>'kind',new_title,coalesce(p_data->>'details',''),dt_start,dt_end,
        (p_data->>'remind_minutes')::int,owner_decision) RETURNING * INTO e;
    ELSE
      UPDATE private.calendar_events SET kind=p_data->>'kind',title=new_title,
        details=coalesce(p_data->>'details',''),starts_at=dt_start,ends_at=dt_end,
        remind_minutes=(p_data->>'remind_minutes')::int,decision_id=owner_decision,
        updated_at=now() WHERE id=e.id RETURNING * INTO e;
    END IF;
    DELETE FROM private.calendar_attendees WHERE event_id=e.id AND user_id<>ALL(invitees);
    INSERT INTO private.calendar_attendees(event_id,user_id)
      SELECT e.id,unnest(invitees) ON CONFLICT(event_id,user_id) DO NOTHING;
    RETURN jsonb_build_object('id',e.id,'saved',true);
  ELSIF p_operation='cancel' THEN
    UPDATE private.calendar_events SET cancelled_at=now(),updated_at=now()
      WHERE id=p_event AND company_id=c AND owner_id=u AND cancelled_at IS NULL
      RETURNING * INTO e;
    IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
    RETURN jsonb_build_object('cancelled',true);
  ELSIF p_operation='respond' THEN
    IF p_data->>'status' NOT IN ('accepted','declined') THEN
      RAISE EXCEPTION 'Choose accept or decline' USING ERRCODE='22023'; END IF;
    UPDATE private.calendar_attendees at SET status=p_data->>'status',responded_at=now()
      WHERE at.user_id=u AND at.event_id=p_event
        AND EXISTS(SELECT 1 FROM private.calendar_events ev
          WHERE ev.id=at.event_id AND ev.company_id=c AND ev.cancelled_at IS NULL)
      RETURNING at.event_id INTO a;
    IF a IS NULL THEN RAISE insufficient_privilege; END IF;
    RETURN jsonb_build_object('status',p_data->>'status');
  END IF;
  RAISE EXCEPTION 'Unknown calendar operation' USING ERRCODE='22023';
END $$;
REVOKE ALL ON FUNCTION private.calendar_workspace(text,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION private.calendar_workspace(text,uuid,jsonb) TO authenticated;
CREATE FUNCTION public.calendar_workspace(
 p_operation text,p_event uuid DEFAULT NULL,p_data jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO ''
AS $$SELECT private.calendar_workspace(p_operation,p_event,p_data)$$;
REVOKE ALL ON FUNCTION public.calendar_workspace(text,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.calendar_workspace(text,uuid,jsonb) TO authenticated;

-- Reminders are delivered through the existing My Day notification inbox.
CREATE FUNCTION private.calendar_reminder_tick()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE total int:=0;
BEGIN
  WITH due AS (
    SELECT ev.id,ev.company_id,ev.title,ev.starts_at,ev.remind_minutes,ev.owner_id user_id
    FROM private.calendar_events ev
    WHERE ev.cancelled_at IS NULL AND ev.remind_minutes IS NOT NULL
      AND now()>=ev.starts_at-make_interval(mins=>ev.remind_minutes)
      AND now()<ev.starts_at+interval '2 minutes'
    UNION ALL
    SELECT ev.id,ev.company_id,ev.title,ev.starts_at,ev.remind_minutes,att.user_id
    FROM private.calendar_events ev JOIN private.calendar_attendees att ON att.event_id=ev.id
    WHERE ev.cancelled_at IS NULL AND ev.remind_minutes IS NOT NULL
      AND att.status IN ('invited','accepted')
      AND now()>=ev.starts_at-make_interval(mins=>ev.remind_minutes)
      AND now()<ev.starts_at+interval '2 minutes'
  ), logged AS (
    INSERT INTO private.calendar_reminder_receipts(event_id,user_id,scheduled_at,reminder_minutes)
    SELECT id,user_id,starts_at,remind_minutes FROM due
    ON CONFLICT DO NOTHING RETURNING event_id,user_id,scheduled_at
  ), notifications AS (
    INSERT INTO private.myday_notifications(owner_id,company_id,title,body)
    SELECT l.user_id,e.company_id,'Upcoming '||e.kind,e.title||' is scheduled for '||
      to_char(e.starts_at,'DD Mon YYYY HH24:MI')||' UTC. Open Calendar to view details.'
    FROM logged l JOIN private.calendar_events e ON e.id=l.event_id
    RETURNING id
  )
  SELECT count(*) INTO total FROM notifications;
  RETURN total;
END $$;
REVOKE ALL ON FUNCTION private.calendar_reminder_tick() FROM PUBLIC,anon,authenticated,service_role;
-- Reuse Vimbre's already configured pg_cron scheduler.
SELECT cron.schedule('vimbre-calendar-reminders','* * * * *','select private.calendar_reminder_tick()');
