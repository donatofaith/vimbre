create table private.chat_reactions (
  message_id uuid not null references public.chat_messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (emoji in ('❤️','😂','😮','😢','👍','🔥')),
  primary key(message_id,user_id)
);
alter table private.chat_reactions enable row level security;
revoke all on private.chat_reactions from public, anon, authenticated, service_role;

create function public.chat_reactions(p_conversation uuid, p_messages uuid[])
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(private.chat_can_access(p_conversation),false) then raise insufficient_privilege; end if;
  if cardinality(p_messages)>500 then raise invalid_parameter_value; end if;
  return coalesce((
    select jsonb_object_agg(grouped.message_id,grouped.items) from (
      select counts.message_id,jsonb_agg(jsonb_build_object('emoji',counts.emoji,'count',counts.total,'mine',counts.mine) order by counts.emoji) items
      from (
        select r.message_id,r.emoji,count(*) total,bool_or(r.user_id=auth.uid()) mine
        from private.chat_reactions r join public.chat_messages m on m.id=r.message_id
        where m.conversation_id=p_conversation and r.message_id=any(p_messages)
        group by r.message_id,r.emoji
      ) counts group by counts.message_id
    ) grouped
  ),'{}'::jsonb);
end $$;

create function public.chat_reaction_set(p_conversation uuid,p_message uuid,p_emoji text default null)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(private.chat_can_access(p_conversation),false)
     or not exists(select 1 from public.chat_messages where id=p_message and conversation_id=p_conversation)
  then raise insufficient_privilege; end if;
  if p_emoji is null then
    delete from private.chat_reactions where message_id=p_message and user_id=auth.uid();
  else
    insert into private.chat_reactions values(p_message,auth.uid(),p_emoji)
    on conflict(message_id,user_id) do update set emoji=excluded.emoji;
  end if;
end $$;
revoke all on function public.chat_reactions(uuid,uuid[]),public.chat_reaction_set(uuid,uuid,text) from public,anon,service_role;
grant execute on function public.chat_reactions(uuid,uuid[]),public.chat_reaction_set(uuid,uuid,text) to authenticated;
