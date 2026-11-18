-- Stage 1: participant-scoped message search and auditable author-only message edits.
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS edited_at timestamptz;
CREATE TABLE IF NOT EXISTS private.chat_message_edits (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 message_id uuid NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
 conversation_id uuid NOT NULL, editor_id uuid NOT NULL REFERENCES public.profiles(id),
 previous_body text NOT NULL, updated_body text NOT NULL,
 edited_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE private.chat_message_edits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.chat_message_edits FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON SEQUENCE private.chat_message_edits_id_seq FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION private.chat_page(p_conversation uuid, p_before bigint, p_anchor uuid, p_after bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb; anchor_seq bigint;
begin
 if not private.chat_can_access(p_conversation) then raise insufficient_privilege using message='This conversation is not available'; end if;
 if p_anchor is not null then select seq into anchor_seq from public.chat_messages where id=p_anchor and conversation_id=p_conversation; if not found then raise exception 'Message not found' using errcode='22023'; end if; end if;
 with rows as (
 select m.id,m.seq,m.sender_id,private.member_name(p.id)as sender_name,m.body,m.reply_to,m.mentions,m.record_path,m.created_at,m.edited_at,
 coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'name',f.name,'path',f.path,'size',f.size,'mime',f.mime)order by f.created_at,f.id) from private.chat_attachments f where f.message_id=m.id),'[]'::jsonb)as attachments,
 case when r.id is not null then jsonb_build_object('id',r.id,'body',left(r.body,160),'sender_name',private.member_name(rp.id)) end as reply,
 coalesce((select jsonb_agg(jsonb_build_object('id',mp.id,'name',private.member_name(mp.id))) from public.profiles mp where mp.id=any(m.mentions)),'[]'::jsonb) as mention_names
 from public.chat_messages m join public.profiles p on p.id=m.sender_id
 left join public.chat_messages r on r.id=m.reply_to left join public.profiles rp on rp.id=r.sender_id
 where m.conversation_id=p_conversation and (p_before is null or m.seq<p_before) and (p_after is null or m.seq>p_after) and (anchor_seq is null or m.seq>=coalesce((select mm.seq from public.chat_messages mm where mm.conversation_id=p_conversation and mm.seq<=anchor_seq order by mm.seq desc offset 24 limit 1),0))
 order by case when anchor_seq is null and p_after is null then m.seq end desc,m.seq asc limit 50
 ) select jsonb_build_object('messages',coalesce((select jsonb_agg(to_jsonb(rows) order by seq) from rows),'[]'::jsonb),
 'members',(select jsonb_agg(private.member_public(p.id)||jsonb_build_object('id',p.id,'company_id',p.company_id,'full_name',private.member_name(p.id),'active',p.active,'last_read_seq',cm.last_read_seq,'joined_at',cm.joined_at) order by p.full_name,p.id) from public.chat_members cm join public.profiles p on p.id=cm.user_id where cm.conversation_id=p_conversation),
 'kind',(select kind from public.chat_conversations where id=p_conversation),
 'can_rename',(select c.kind='group'and(not c.is_team or c.created_by=auth.uid()or exists(select 1 from public.profiles where id=auth.uid()and role='hr_admin'))from public.chat_conversations c where id=p_conversation),'title',(select title from public.chat_conversations where id=p_conversation)) into result;
 return result||jsonb_build_object('has_older',exists(select 1 from public.chat_messages where conversation_id=p_conversation and seq<(result->'messages'->0->>'seq')::bigint),'has_newer',exists(select 1 from public.chat_messages where conversation_id=p_conversation and seq>(result->'messages'->-1->>'seq')::bigint),'latest_seq',(select max(seq)from public.chat_messages where conversation_id=p_conversation));
end $function$
;

CREATE OR REPLACE FUNCTION private.chat_message_search(p_conversation uuid,p_query text,p_before bigint)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
DECLARE q text:=btrim(coalesce(p_query,'')); result jsonb;
BEGIN
 IF NOT private.chat_can_access(p_conversation) THEN RAISE insufficient_privilege USING MESSAGE='This conversation is not available'; END IF;
 IF char_length(q) NOT BETWEEN 2 AND 100 OR (p_before IS NOT NULL AND p_before<1) THEN RAISE EXCEPTION 'Search for 2 to 100 characters' USING ERRCODE='22023'; END IF;
 WITH matched AS MATERIALIZED (
   SELECT m.id,m.seq,substring(m.body from greatest(1,position(lower(q) in lower(m.body))-65) for 220) AS preview,
   private.member_name(m.sender_id) AS sender_name,m.created_at,m.edited_at
   FROM public.chat_messages m
   WHERE m.conversation_id=p_conversation AND (p_before IS NULL OR m.seq<p_before)
   AND position(lower(q) in lower(m.body))>0
   ORDER BY m.seq DESC LIMIT 31
 ) SELECT jsonb_build_object(
   'hits',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.seq DESC) FROM (SELECT * FROM matched ORDER BY seq DESC LIMIT 30) r),'[]'::jsonb),
   'has_more',(SELECT count(*)>30 FROM matched)
 ) INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION private.chat_message_search(uuid,text,bigint) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION private.chat_message_search(uuid,text,bigint) TO authenticated;
CREATE OR REPLACE FUNCTION public.chat_message_search(p_conversation uuid,p_query text,p_before bigint DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO '' AS $$
 SELECT private.chat_message_search(p_conversation,p_query,p_before)
$$;
REVOKE ALL ON FUNCTION public.chat_message_search(uuid,text,bigint) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.chat_message_search(uuid,text,bigint) TO authenticated;
CREATE OR REPLACE FUNCTION private.chat_edit(p_conversation uuid,p_message uuid,p_body text,p_expected_body text,p_mentions uuid[])
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE item public.chat_messages; tenant uuid; new_body text:=btrim(coalesce(p_body,''));
 new_mentions uuid[]:=coalesce(p_mentions,'{}'::uuid[]); changed_at timestamptz;
BEGIN
 IF NOT private.chat_can_access(p_conversation) THEN RAISE insufficient_privilege USING MESSAGE='This conversation is not available'; END IF;
 SELECT * INTO item FROM public.chat_messages WHERE id=p_message AND conversation_id=p_conversation FOR UPDATE;
 IF NOT FOUND OR item.sender_id IS DISTINCT FROM auth.uid() THEN RAISE insufficient_privilege USING MESSAGE='You can only edit your own message'; END IF;
 IF clock_timestamp() >= item.created_at + interval '30 minutes' THEN RAISE EXCEPTION 'Messages can only be edited within 30 minutes' USING ERRCODE='22023'; END IF;
 IF item.body IS DISTINCT FROM p_expected_body THEN RAISE EXCEPTION 'Message changed elsewhere. Reload and try again' USING ERRCODE='40001'; END IF;
 IF char_length(new_body) NOT BETWEEN 1 AND 4000 OR cardinality(new_mentions)>50 OR array_position(new_mentions,NULL) IS NOT NULL THEN
   RAISE EXCEPTION 'Enter a message of up to 4,000 characters' USING ERRCODE='22023'; END IF;
 SELECT company_id INTO tenant FROM public.chat_conversations WHERE id=p_conversation;
 IF EXISTS (SELECT 1 FROM unnest(new_mentions) mid WHERE NOT EXISTS (
   SELECT 1 FROM public.chat_members cm JOIN public.profiles p ON p.id=cm.user_id
   WHERE cm.conversation_id=p_conversation AND p.id=mid AND p.company_id=tenant AND p.active
 )) THEN RAISE EXCEPTION 'Mention a current participant' USING ERRCODE='22023'; END IF;
 IF item.body=new_body AND item.mentions=new_mentions THEN RETURN jsonb_build_object('body',item.body,'edited_at',item.edited_at,'mentions',item.mentions); END IF;
 changed_at:=clock_timestamp();
 UPDATE public.chat_messages SET body=new_body,mentions=new_mentions,edited_at=changed_at WHERE id=item.id;
 INSERT INTO private.chat_message_edits(message_id,conversation_id,editor_id,previous_body,updated_body,edited_at)
 VALUES(item.id,p_conversation,auth.uid(),item.body,new_body,changed_at);
 RETURN jsonb_build_object('body',new_body,'edited_at',changed_at,'mentions',new_mentions);
END $$;
REVOKE ALL ON FUNCTION private.chat_edit(uuid,uuid,text,text,uuid[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION private.chat_edit(uuid,uuid,text,text,uuid[]) TO authenticated;
CREATE OR REPLACE FUNCTION public.chat_edit(p_conversation uuid,p_message uuid,p_body text,p_expected_body text,p_mentions uuid[] DEFAULT '{}'::uuid[])
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO '' AS $$
 SELECT private.chat_edit(p_conversation,p_message,p_body,p_expected_body,p_mentions)
$$;
REVOKE ALL ON FUNCTION public.chat_edit(uuid,uuid,text,text,uuid[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.chat_edit(uuid,uuid,text,text,uuid[]) TO authenticated;
