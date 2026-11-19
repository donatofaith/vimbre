-- Fix chat-derived Capture confirmation for both tasks and decisions.
-- actions.source_url and decisions.source_url require absolute HTTPS URLs.
-- Keep the existing access controls and provenance mapping unchanged.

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
  -- Records require an absolute HTTP(S) source URL. Keep direct evidence links
  -- for single-message captures even when the AI did not include a quotation.
  IF source_msg IS NULL AND
     (SELECT count(*) FROM private.chat_capture_messages WHERE capture_id=NEW.capture_id)=1 THEN
    SELECT message_id INTO source_msg
      FROM private.chat_capture_messages WHERE capture_id=NEW.capture_id LIMIT 1;
  END IF;
  target_url:='https://vimbre.com/app/chat?conversation='||room::text||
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
