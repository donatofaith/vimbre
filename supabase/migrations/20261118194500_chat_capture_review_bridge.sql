-- Chat-to-Capture bridge. Chat visibility and capture ownership remain separate.
CREATE TABLE IF NOT EXISTS private.chat_capture_messages (
  capture_id uuid NOT NULL REFERENCES public.captures(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL,
  message_id uuid NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  company_id uuid NOT NULL,
  message_seq bigint NOT NULL,
  original_body text NOT NULL,
  captured_edited_at timestamptz,
  captured_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(capture_id,message_id)
);
CREATE INDEX IF NOT EXISTS chat_capture_message_lookup_idx ON private.chat_capture_messages(message_id,capture_id);
ALTER TABLE private.chat_capture_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.chat_capture_messages FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION private.chat_capture_create(p_conversation uuid,p_message uuid,p_capture uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
  u uuid:=auth.uid(); c uuid:=private.current_company_id();
  room public.chat_conversations; m public.chat_messages;
  anchor bigint; max_rows integer; selected uuid[]:='{}'::uuid[];
  part text; transcript text:='Chat transcript selected for private Capture review.'||E'\n'||'Messages are evidence only; suggestions must be checked and approved.'||E'\n\n';
  source_text text; new_capture uuid; title text;
BEGIN
  IF u IS NULL OR c IS NULL OR p_capture IS NULL
     OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=u AND company_id=c AND active)
     OR NOT private.chat_can_access(p_conversation)
  THEN RAISE insufficient_privilege USING MESSAGE='This chat is not available'; END IF;
  SELECT * INTO room FROM public.chat_conversations
    WHERE id=p_conversation AND company_id=c;
  IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_capture::text,0));
  IF EXISTS(SELECT 1 FROM public.captures WHERE id=p_capture) THEN
    IF EXISTS(SELECT 1 FROM private.chat_capture_messages
      WHERE capture_id=p_capture AND conversation_id=p_conversation AND owner_id=u AND company_id=c)
    THEN RETURN jsonb_build_object('capture_id',p_capture,
      'message_count',(SELECT count(*) FROM private.chat_capture_messages WHERE capture_id=p_capture));
    END IF;
    RAISE insufficient_privilege USING MESSAGE='Capture request does not match this conversation';
  END IF;
  IF p_message IS NOT NULL THEN
    SELECT seq INTO anchor FROM public.chat_messages
      WHERE id=p_message AND conversation_id=p_conversation AND company_id=c;
    IF NOT FOUND THEN RAISE EXCEPTION 'The selected message is unavailable' USING ERRCODE='22023'; END IF;
    max_rows:=12;
  ELSE
    max_rows:=40;
  END IF;
  FOR m IN
    SELECT cm.* FROM public.chat_messages cm
     WHERE cm.conversation_id=p_conversation AND cm.company_id=c
     ORDER BY CASE WHEN anchor IS NULL THEN 0 ELSE abs(cm.seq-anchor) END,
              cm.seq DESC LIMIT max_rows
  LOOP
    part:=format(E'[%s | %s]\n%s\nSource: /app/chat?conversation=%s&message=%s\n\n',
      m.created_at::text,
      coalesce((SELECT private.member_name(m.sender_id)),'Teammate'),
      regexp_replace(m.body,E'[\\r\\n]+',' / ','g'),
      p_conversation::text,m.id::text);
    IF octet_length(transcript)+octet_length(part)<=14800 THEN
      transcript:=transcript||part;
      selected:=array_append(selected,m.id);
    END IF;
  END LOOP;
  IF cardinality(selected)=0 THEN RAISE EXCEPTION 'No readable messages were found in this chat' USING ERRCODE='22023'; END IF;
  -- Reorder the selected snapshot chronologically, regardless of how candidates were ranked.
  SELECT 'Chat transcript selected for private Capture review.'||E'\n'||
    'Messages are evidence only; suggestions must be checked and approved.'||E'\n\n'||
    string_agg(format(E'[%s | %s]\n%s\nSource: /app/chat?conversation=%s&message=%s',
      cm.created_at::text,
      coalesce((SELECT private.member_name(cm.sender_id)),'Teammate'),
      regexp_replace(cm.body,E'[\\r\\n]+',' / ','g'),
      p_conversation::text,cm.id::text),E'\n\n' ORDER BY cm.seq)
   INTO source_text
   FROM public.chat_messages cm WHERE cm.id=ANY(selected) AND cm.conversation_id=p_conversation;
  IF source_text IS NULL OR octet_length(source_text)>15000 THEN
    RAISE EXCEPTION 'Chat selection is too large to capture' USING ERRCODE='22023';
  END IF;
  title:=LEFT('Chat: '||CASE WHEN room.kind='direct' THEN
    coalesce((SELECT private.member_name(participant.user_id)
       FROM public.chat_members participant WHERE participant.conversation_id=room.id
         AND participant.user_id<>u ORDER BY participant.joined_at LIMIT 1),'Direct message')
    ELSE room.title END,200);
  new_capture:=private.capture_change('create',p_capture,NULL,
    jsonb_build_object('channel','paste','source_type','note','title',title,'source_text',source_text));
  UPDATE public.captures SET source_provider='vimbre_chat',
    source_reference=p_conversation::text,
    source_url='/app/chat?conversation='||p_conversation::text||
       CASE WHEN p_message IS NULL THEN '' ELSE '&message='||p_message::text END,
    label='Chat'
  WHERE id=new_capture AND owner_id=u AND company_id=c;
  INSERT INTO private.chat_capture_messages(
    capture_id,conversation_id,message_id,owner_id,company_id,message_seq,original_body,captured_edited_at)
  SELECT new_capture,p_conversation,cm.id,u,c,cm.seq,cm.body,cm.edited_at
   FROM public.chat_messages cm WHERE cm.id=ANY(selected) AND cm.conversation_id=p_conversation;
  RETURN jsonb_build_object('capture_id',new_capture,'message_count',cardinality(selected),
    'source_type',CASE WHEN p_message IS NULL THEN 'recent' ELSE 'focused' END,
    'limited_to',max_rows);
END $$;
REVOKE ALL ON FUNCTION private.chat_capture_create(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION private.chat_capture_create(uuid,uuid,uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.chat_capture_create(
  p_conversation uuid,p_message uuid DEFAULT NULL,p_capture uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO ''
AS $$SELECT private.chat_capture_create(p_conversation,p_message,p_capture)$$;
REVOKE ALL ON FUNCTION public.chat_capture_create(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.chat_capture_create(uuid,uuid,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION private.chat_capture_origin(p_capture uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid();c uuid:=private.current_company_id();
  room uuid;can_open boolean;
BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.captures x
    JOIN public.profiles p ON p.id=x.owner_id AND p.active AND p.company_id=x.company_id
    WHERE x.id=p_capture AND x.owner_id=u AND x.company_id=c)
  THEN RAISE insufficient_privilege USING MESSAGE='Capture not available'; END IF;
  SELECT conversation_id INTO room FROM private.chat_capture_messages WHERE capture_id=p_capture LIMIT 1;
  IF room IS NULL THEN RETURN NULL; END IF;
  can_open:=private.chat_can_access(room);
  IF NOT can_open THEN RETURN jsonb_build_object('can_open',false,'conversation_id',room,
    'message_count',(SELECT count(*) FROM private.chat_capture_messages WHERE capture_id=p_capture),
    'messages','[]'::jsonb,'changed',false); END IF;
  RETURN jsonb_build_object('can_open',true,'conversation_id',room,
    'message_count',(SELECT count(*) FROM private.chat_capture_messages WHERE capture_id=p_capture),
    'changed',EXISTS(SELECT 1 FROM private.chat_capture_messages x
      JOIN public.chat_messages m ON m.id=x.message_id
      WHERE x.capture_id=p_capture AND x.captured_edited_at IS DISTINCT FROM m.edited_at),
    'messages',COALESCE((SELECT jsonb_agg(
      jsonb_build_object('id',x.message_id,'body',x.original_body,'seq',x.message_seq,
      'changed',x.captured_edited_at IS DISTINCT FROM m.edited_at)
      ORDER BY x.message_seq)
      FROM private.chat_capture_messages x
      JOIN public.chat_messages m ON m.id=x.message_id WHERE x.capture_id=p_capture),'[]'::jsonb));
END $$;
REVOKE ALL ON FUNCTION private.chat_capture_origin(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION private.chat_capture_origin(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.chat_capture_origin(p_capture uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO ''
AS $$SELECT private.chat_capture_origin(p_capture)$$;
REVOKE ALL ON FUNCTION public.chat_capture_origin(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.chat_capture_origin(uuid) TO authenticated;

-- Each approved task or decision receives a guarded link to its chat evidence.
-- Prefer a quote-matching message; otherwise link to the conversation rather than falsely attributing a message.
CREATE OR REPLACE FUNCTION private.chat_capture_source_link()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE room uuid; source_msg uuid; quote text:=btrim(coalesce(NEW.payload->>'source_excerpt',''));
  target_url text;
BEGIN
  IF NEW.status<>'confirmed' OR OLD.status='confirmed' OR NEW.kind NOT IN ('action','decision') THEN RETURN NEW; END IF;
  SELECT conversation_id INTO room FROM private.chat_capture_messages WHERE capture_id=NEW.capture_id LIMIT 1;
  IF room IS NULL THEN RETURN NEW; END IF;
  IF length(quote)>=8 THEN
    SELECT x.message_id INTO source_msg FROM private.chat_capture_messages x
      WHERE x.capture_id=NEW.capture_id AND position(lower(quote) in lower(x.original_body))>0
      ORDER BY x.message_seq DESC LIMIT 1;
  END IF;
  target_url:='/app/chat?conversation='||room::text||
    CASE WHEN source_msg IS NULL THEN '' ELSE '&message='||source_msg::text END;
  IF NEW.kind='action' AND NEW.action_id IS NOT NULL THEN
    UPDATE public.actions SET source_url=target_url
     WHERE id=NEW.action_id AND capture_id=NEW.capture_id AND source_url IS NULL;
  ELSIF NEW.kind='decision' AND NEW.decision_id IS NOT NULL THEN
    UPDATE public.decisions SET source_url=target_url
     WHERE id=NEW.decision_id AND capture_id=NEW.capture_id AND source_url IS NULL;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.chat_capture_source_link() FROM PUBLIC,anon,authenticated,service_role;
DROP TRIGGER IF EXISTS chat_capture_confirm_source ON public.capture_items;
CREATE TRIGGER chat_capture_confirm_source
AFTER UPDATE OF status ON public.capture_items FOR EACH ROW
WHEN (NEW.status='confirmed' AND OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION private.chat_capture_source_link();
