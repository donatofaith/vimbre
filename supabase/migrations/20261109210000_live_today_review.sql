CREATE OR REPLACE FUNCTION private.myday_daily(p_action text DEFAULT 'get'::text, p_task uuid DEFAULT NULL::uuid, p_day date DEFAULT NULL::date, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid();c uuid:=private.current_company_id();tz text;today date;chosen date;review private.myday_day_reviews;settings jsonb;
begin
 if u is null or c is null or not exists(select 1 from public.profiles where id=u and company_id=c and active)then raise insufficient_privilege;end if;
 tz:=coalesce((select timezone from public.work_preferences where owner_id=u),'Europe/London');today:=(now()at time zone tz)::date;chosen:=coalesce(p_day,today);
 if chosen>today or chosen<today-interval '5 years'then raise invalid_parameter_value;end if;
 if p_action='settings'then return jsonb_build_object('enabled',coalesce((select enabled from private.myday_daily_preferences where owner_id=u and company_id=c),true),'timezone',tz,'work_end',coalesce((select o.settings->>'work_end' from private.myday_personal_options o where o.owner_id=u and o.company_id=c),'17:00'));end if;
 if p_action='preferences'then
  if jsonb_typeof(p_data->'enabled')is distinct from 'boolean'then raise invalid_parameter_value;end if;
  insert into private.myday_daily_preferences values(u,c,(p_data->>'enabled')::boolean)on conflict(owner_id)do update set enabled=excluded.enabled;
 elsif p_action='accept'then
  if not exists(select 1 from public.actions where id=p_task and owner_id=u and company_id=c and deleted_at is null and purged_at is null and missed_at is null and status<>'done')then raise insufficient_privilege;end if;
  insert into private.myday_daily_choices values(u,c,today,p_task)on conflict do nothing;
 elsif p_action<>'get'then raise invalid_parameter_value;end if;
 select * into review from private.myday_day_reviews where owner_id=u and company_id=c and day=chosen;
 settings:=coalesce((select o.settings from private.myday_personal_options o where owner_id=u),'{}');
 return jsonb_build_object('today',today,'day',chosen,'timezone',tz,'wrapup_enabled',coalesce((select enabled from private.myday_daily_preferences where owner_id=u and company_id=c),true),'show_review',p_day is not null or review.owner_id is not null or(now()at time zone tz)::time>=coalesce((settings->>'work_end')::time,time '17:00'),
 'priorities',coalesce((select jsonb_agg(to_jsonb(t))from(select a.id,a.title,a.due_date,a.priority,a.source_kind,(a.source_role_id is not null or a.stable_role_item_id is not null)as role_linked,exists(select 1 from private.myday_daily_choices x where x.owner_id=u and x.company_id=c and x.day=today and x.task_id=a.id)accepted,
 case when a.due_date<today then 'Overdue'when a.priority='high'then 'Marked high priority'when a.due_date=today then 'Due today'when a.source_role_id is not null or a.stable_role_item_id is not null then 'From your role'when a.capture_id is not null then 'Extracted task to schedule'else 'Open task to schedule'end as why
 from public.actions a where a.owner_id=u and a.company_id=c and a.status<>'done'and a.deleted_at is null and a.purged_at is null and a.missed_at is null and(a.due_date<=today or a.due_date is null or a.priority='high'or a.pinned_at is not null)
 order by accepted desc,(a.due_date<today)desc nulls last,(a.priority='high')desc,(a.due_date=today)desc nulls last,(a.source_role_id is not null or a.stable_role_item_id is not null)desc,a.due_at nulls last,a.created_at,a.id limit 6)t),'[]'),
 'decisions',coalesce((select jsonb_agg(to_jsonb(t))from(select i.id,i.capture_id,i.kind,i.version,i.payload,false duplicate from public.capture_items i join public.captures cap on cap.id=i.capture_id and cap.owner_id=u and cap.company_id=c and cap.deleted_at is null where i.owner_id=u and i.company_id=c and i.kind='decision'and i.status='pending'order by (i.payload->>'priority'in('high','critical'))desc nulls last,i.created_at,i.id limit 5)t),'[]'),
 'done',coalesce((select jsonb_agg(to_jsonb(t))from(select a.id,a.title,a.status,a.due_date from public.actions a where a.owner_id=u and a.company_id=c and a.deleted_at is null and a.purged_at is null and(case when chosen<today and review.owner_id is not null then a.id=any(review.done_ids)else a.status='done'and(a.completed_at at time zone tz)::date=chosen end)order by a.completed_at desc,a.id limit 100)t),'[]'),
 'waiting',coalesce((select jsonb_agg(to_jsonb(t))from(select a.id,a.title,a.status,a.due_date from public.actions a where a.owner_id=u and a.company_id=c and a.deleted_at is null and a.purged_at is null and a.missed_at is null and(case when chosen<today and review.owner_id is not null then a.id=any(review.pending_ids)else a.status<>'done'and(a.due_date<=chosen or exists(select 1 from private.myday_daily_choices x where x.owner_id=u and x.day=chosen and x.task_id=a.id))end)order by a.due_at nulls last,a.id limit 100)t),'[]'),'recorded_at',review.created_at);
end $function$
;
