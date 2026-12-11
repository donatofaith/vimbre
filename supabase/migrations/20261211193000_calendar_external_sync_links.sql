
-- Calendar synchronisation mappings stay in the private schema.
-- Every exposed operation checks the currently authenticated workspace member and owner.
create table if not exists private.calendar_external_links(
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 owner_id uuid not null,
 event_id uuid not null references private.calendar_events(id) on delete cascade,
 provider text not null check(provider in ('gcal','outlook')),
 external_id text not null check(length(external_id) between 1 and 300),
 external_etag text not null default '',
 origin text not null check(origin in ('local','external')),
 synced_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 unique(owner_id,provider,event_id),
 unique(owner_id,provider,external_id)
);
create index if not exists calendar_external_links_company on private.calendar_external_links(company_id,owner_id,provider);
alter table private.calendar_external_links enable row level security;
revoke all on private.calendar_external_links from public,anon,authenticated;

create or replace function public.calendar_external_sync(p_action text,p_provider text,p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $fn$
#variable_conflict error
declare
 u uuid:=auth.uid();c uuid:=private.current_company_id();v private.calendar_events;lk private.calendar_external_links;
 eid uuid;remote_id text;remote_title text;remote_details text;from_at timestamptz;to_at timestamptz;remote_tag text;affected integer;
 begin_at timestamptz;end_at timestamptz;
begin
 if u is null or c is null or not exists(select 1 from public.profiles where id=u and company_id=c and active)
 then raise insufficient_privilege using message='Sign in to your workspace';end if;
 if p_provider not in ('gcal','outlook') or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>12000
 then raise exception 'Invalid calendar sync data' using errcode='22023'; end if;

 if p_action='list' then
  begin_at:=(p_data->>'from')::timestamptz;end_at:=(p_data->>'to')::timestamptz;
  if begin_at is null or end_at is null or end_at<=begin_at or end_at>begin_at+interval '62 days'
  then raise exception 'Invalid calendar range' using errcode='22023';end if;
  return coalesce((select jsonb_agg(to_jsonb(row) order by row.starts_at,row.id) from(
   select ev.id,ev.title,ev.details,ev.starts_at,ev.ends_at,ev.updated_at,ev.cancelled_at,
          link.external_id,link.external_etag,link.origin,link.synced_at
   from private.calendar_events ev
   left join private.calendar_external_links link on link.event_id=ev.id and link.provider=p_provider and link.owner_id=u
   where ev.owner_id=u and ev.company_id=c and ev.starts_at>=begin_at and ev.starts_at<end_at
   order by ev.starts_at,ev.id limit 250
  )row),'[]'::jsonb);
 end if;

 if p_action='import' then
  remote_id:=btrim(coalesce(p_data->>'external_id',''));
  remote_tag:=left(coalesce(p_data->>'etag',''),250);
  remote_title:=left(btrim(coalesce(p_data->>'title','')),180);
  remote_details:=left(coalesce(p_data->>'details',''),2000);
  from_at:=(p_data->>'starts_at')::timestamptz;to_at:=(p_data->>'ends_at')::timestamptz;
  if length(remote_id) not between 1 and 300 or remote_title='' or from_at is null or to_at is null
    or to_at<=from_at or to_at>from_at+interval '24 hours'
  then raise exception 'Invalid external event' using errcode='22023';end if;
  select * into lk from private.calendar_external_links where owner_id=u and company_id=c and provider=p_provider and external_id=remote_id for update;
  if found then
    select * into v from private.calendar_events where id=lk.event_id and owner_id=u and company_id=c for update;
    if v.id is null then raise insufficient_privilege;end if;
    if lk.external_etag=remote_tag then return jsonb_build_object('id',v.id,'state','unchanged');end if;
    if v.updated_at>lk.synced_at+interval '1 second' then return jsonb_build_object('id',v.id,'state','conflict');end if;
    update private.calendar_events set title=remote_title,details=remote_details,starts_at=from_at,ends_at=to_at,updated_at=now() where id=v.id;
    update private.calendar_external_links set external_etag=remote_tag,synced_at=now() where id=lk.id;
    return jsonb_build_object('id',v.id,'state','updated');
  end if;
  insert into private.calendar_events(company_id,owner_id,kind,title,details,starts_at,ends_at,remind_minutes)
   values(c,u,'meeting',remote_title,remote_details,from_at,to_at,15) returning * into v;
  insert into private.calendar_external_links(company_id,owner_id,event_id,provider,external_id,external_etag,origin)
   values(c,u,v.id,p_provider,remote_id,remote_tag,'external');
  return jsonb_build_object('id',v.id,'state','imported');
 end if;

 if p_action='linked' then
  eid:=(p_data->>'event_id')::uuid;remote_id:=btrim(coalesce(p_data->>'external_id',''));remote_tag:=left(coalesce(p_data->>'etag',''),250);
  if eid is null or length(remote_id) not between 1 and 300 then raise exception 'Invalid link' using errcode='22023';end if;
  select * into v from private.calendar_events where id=eid and owner_id=u and company_id=c for update;
  if v.id is null then raise insufficient_privilege;end if;
  insert into private.calendar_external_links(company_id,owner_id,event_id,provider,external_id,external_etag,origin)
  values(c,u,eid,p_provider,remote_id,remote_tag,'local')
  on conflict(owner_id,provider,event_id) do update set
   external_etag=excluded.external_etag,synced_at=now()
  where private.calendar_external_links.external_id=excluded.external_id;
  get diagnostics affected=row_count;
  if affected<>1 then raise exception 'Conflicting calendar link' using errcode='23505';end if;
  return jsonb_build_object('id',eid,'state','linked');
 end if;

 if p_action='updated' then
  eid:=(p_data->>'event_id')::uuid;remote_id:=btrim(coalesce(p_data->>'external_id',''));remote_tag:=left(coalesce(p_data->>'etag',''),250);
  update private.calendar_external_links set external_etag=remote_tag,synced_at=now()
  where owner_id=u and company_id=c and provider=p_provider and event_id=eid and external_id=remote_id;
  if not found then raise insufficient_privilege;end if;
  return jsonb_build_object('state','updated');
 end if;
 raise exception 'Unknown calendar sync operation' using errcode='22023';
end;$fn$;
revoke all on function public.calendar_external_sync(text,text,jsonb) from public,anon;
grant execute on function public.calendar_external_sync(text,text,jsonb) to authenticated;
