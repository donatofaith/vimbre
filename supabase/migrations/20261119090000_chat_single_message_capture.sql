-- Always extract only the explicitly selected chat message. No adjacent content.
-- This remains owner- and participant-scoped through chat_can_access.
CREATE OR REPLACE FUNCTION private.chat_capture_create(p_conversation uuid,p_message uuid,p_capture uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
  u uuid:=auth.uid(); c uuid:=private.current_company_id();
  room public.chat_conversations; m public.chat_messages;
  selected uuid[]:='{}'::uuid[];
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
  -- A message-scoped Extract must never include earlier or later messages.
  IF p_message IS NULL THEN
    RAISE EXCEPTION 'Choose a specific message to extract' USING ERRCODE='22023';
  END IF;
  SELECT * INTO m FROM public.chat_messages cm
    WHERE cm.id=p_message AND cm.conversation_id=p_conversation AND cm.company_id=c;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This message is no longer available' USING ERRCODE='22023';
  END IF;
  IF NULLIF(btrim(m.body),'') IS NULL THEN
    RAISE EXCEPTION 'This message has no text to extract' USING ERRCODE='22023';
  END IF;
  IF octet_length(m.body)>14800 THEN
    RAISE EXCEPTION 'This message is too long to extract. Copy the relevant part into Capture.' USING ERRCODE='22023';
  END IF;
  selected:=ARRAY[m.id];
  -- The AI sees exactly the selected message body; authorship and source live
  -- separately in the protected provenance table.
  source_text:=m.body;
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
       '&message='||p_message::text,
    label='Chat'
  WHERE id=new_capture AND owner_id=u AND company_id=c;
  INSERT INTO private.chat_capture_messages(
    capture_id,conversation_id,message_id,owner_id,company_id,message_seq,original_body,captured_edited_at)
  SELECT new_capture,p_conversation,cm.id,u,c,cm.seq,cm.body,cm.edited_at
   FROM public.chat_messages cm WHERE cm.id=ANY(selected) AND cm.conversation_id=p_conversation;
  RETURN jsonb_build_object('capture_id',new_capture,'message_count',cardinality(selected),
    'source_type','message',
    'limited_to',1);
END $$;
