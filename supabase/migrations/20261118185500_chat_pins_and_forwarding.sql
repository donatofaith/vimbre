-- Conversation-scoped pins and authenticated message forwards.
CREATE TABLE IF NOT EXISTS private.chat_pinned_messages(
  conversation_id uuid NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  message_id uuid NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  pinned_by uuid NOT NULL REFERENCES public.profiles(id),
  pinned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id,message_id)
);
CREATE INDEX IF NOT EXISTS chat_pins_recent_idx ON private.chat_pinned_messages(conversation_id,pinned_at DESC);
ALTER TABLE private.chat_pinned_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.chat_pinned_messages FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION private.chat_pin_action(
 p_conversation uuid,p_message uuid,p_operation text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE viewer uuid:=auth.uid(); item public.chat_messages; total int; pinned bool;
BEGIN
 IF NOT private.chat_can_access(p_conversation) THEN
   RAISE insufficient_privilege USING MESSAGE='This conversation is not available'; END IF;
 IF p_operation='list' THEN
   RETURN coalesce((
     SELECT jsonb_agg(jsonb_build_object(
       'message_id',pins.message_id,'pinned_at',pins.pinned_at,
       'preview',left(m.body,150),'sender_name',private.member_name(m.sender_id))
       ORDER BY pins.pinned_at DESC)
     FROM private.chat_pinned_messages pins
     JOIN public.chat_messages m ON m.id=pins.message_id AND m.conversation_id=p_conversation
     WHERE pins.conversation_id=p_conversation),'[]'::jsonb);
 END IF;
 IF p_operation NOT IN ('pin','unpin') OR p_message IS NULL THEN
   RAISE EXCEPTION 'Choose a message action' USING ERRCODE='22023'; END IF;
 SELECT * INTO item FROM public.chat_messages WHERE id=p_message AND conversation_id=p_conversation;
 IF NOT FOUND THEN RAISE EXCEPTION 'Message is no longer available' USING ERRCODE='22023'; END IF;
 IF p_operation='pin' THEN
   PERFORM pg_advisory_xact_lock(hashtextextended(p_conversation::text||':pins',0));
   SELECT count(*) INTO total FROM private.chat_pinned_messages WHERE conversation_id=p_conversation;
   IF total>=20 AND NOT EXISTS(SELECT 1 FROM private.chat_pinned_messages
       WHERE conversation_id=p_conversation AND message_id=p_message)
   THEN RAISE EXCEPTION 'A conversation can contain up to 20 pinned messages' USING ERRCODE='22023'; END IF;
   INSERT INTO private.chat_pinned_messages(conversation_id,message_id,pinned_by)
      VALUES(p_conversation,p_message,viewer) ON CONFLICT DO NOTHING;
 ELSE
   DELETE FROM private.chat_pinned_messages WHERE conversation_id=p_conversation AND message_id=p_message;
 END IF;
 SELECT EXISTS(SELECT 1 FROM private.chat_pinned_messages
   WHERE conversation_id=p_conversation AND message_id=p_message) INTO pinned;
 RETURN jsonb_build_object('message_id',p_message,'pinned',pinned);
END $$;
REVOKE ALL ON FUNCTION private.chat_pin_action(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION private.chat_pin_action(uuid,uuid,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.chat_pin_action(
 p_conversation uuid,p_message uuid DEFAULT NULL,p_operation text DEFAULT 'list')
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO ''
AS $$SELECT private.chat_pin_action(p_conversation,p_message,p_operation)$$;
REVOKE ALL ON FUNCTION public.chat_pin_action(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.chat_pin_action(uuid,uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION private.chat_forward_message(
 p_conversation uuid,p_message uuid,p_target uuid,p_new_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE item public.chat_messages; viewer uuid:=auth.uid(); data text; new_body text;
BEGIN
 IF p_conversation=p_target OR NOT private.chat_can_access(p_conversation)
    OR NOT private.chat_can_access(p_target)
 THEN RAISE insufficient_privilege USING MESSAGE='Conversation not available'; END IF;
 SELECT * INTO item FROM public.chat_messages
 WHERE id=p_message AND conversation_id=p_conversation;
 IF NOT FOUND THEN RAISE EXCEPTION 'Message not available' USING ERRCODE='22023'; END IF;
 IF p_new_id IS NULL THEN RAISE EXCEPTION 'Invalid message' USING ERRCODE='22023'; END IF;
 -- Forward the text, not attachments or source private links. Access is checked for both chats.
 new_body:='Forwarded from '||left(private.member_name(item.sender_id),80)||E':\n'||item.body;
 IF char_length(new_body)>4000 THEN
   RAISE EXCEPTION 'This message is too long to forward. Copy its text instead.' USING ERRCODE='22023'; END IF;
 RETURN private.chat_send(p_target,p_new_id,new_body,NULL,'{}'::uuid[],NULL);
END $$;
REVOKE ALL ON FUNCTION private.chat_forward_message(uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION private.chat_forward_message(uuid,uuid,uuid,uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.chat_forward_message(
 p_conversation uuid,p_message uuid,p_target uuid,p_new_id uuid)
RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path TO ''
AS $$SELECT private.chat_forward_message(p_conversation,p_message,p_target,p_new_id)$$;
REVOKE ALL ON FUNCTION public.chat_forward_message(uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.chat_forward_message(uuid,uuid,uuid,uuid) TO authenticated;
