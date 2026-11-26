
-- Vacancy publishing and role-specific applications. Existing general enquiries remain intact.
create table private.career_openings(
 id uuid primary key default gen_random_uuid(),
 draft jsonb not null,
 published jsonb,
 status text not null default 'draft' check(status in ('draft','published','closed')),
 revision integer not null default 1,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check ((status='published')=(published is not null))
);
alter table private.career_openings enable row level security;
revoke all on private.career_openings from public,anon,authenticated,service_role,console_backend;
create table private.career_job_applications(
 enquiry_id uuid primary key references private.career_enquiries(id) on delete cascade,
 opening_id uuid not null references private.career_openings(id),
 opening_title text not null,
 notification_email text not null,
 resume bytea not null check(octet_length(resume) between 5 and 2097152),
 review_status text not null default 'new' check(review_status in ('new','reviewing','shortlisted','contacted','rejected','archived')),
 revision integer not null default 1
);
alter table private.career_job_applications enable row level security;
revoke all on private.career_job_applications from public,anon,authenticated,service_role,console_backend;
create index career_job_applications_opening_idx on private.career_job_applications(opening_id);
create index career_openings_published_idx on private.career_openings(updated_at desc) where status='published';

create function private.career_valid_opening(d jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare p jsonb; im jsonb; begin
 if jsonb_typeof(d) is distinct from 'object' or octet_length(d::text)>65000
 or not (d ?& array['title','location','employment','description','method','target','notificationEmail'])
 or exists(select 1 from jsonb_object_keys(d) k where k not in ('title','location','employment','description','method','target','notificationEmail','image'))
 then return false; end if;
 if exists(select 1 from jsonb_each(d) e where e.key not in ('description','image') and jsonb_typeof(e.value)<>'string') then return false; end if;
 if length(btrim(d->>'title')) not between 1 and 160 or length(btrim(d->>'location')) not between 1 and 120
 or d->>'employment' not in ('Full-time','Part-time','Contract','Internship','Volunteer')
 or d->>'method' not in ('direct','external','email') or length(d->>'target')>2048
 or length(d->>'notificationEmail')>254 or (d->>'notificationEmail') !~ '^[A-Za-z0-9.!@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
 then return false; end if;
 if d->>'method'='direct' and d->>'target'<>'' then return false; end if;
 if d->>'method'='email' and (length(d->>'target')>254 or (d->>'target') !~ '^[A-Za-z0-9.!#$%&''*+/=?^_{}|~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') then return false; end if;
 if d->>'method'='external' and ((d->>'target') !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$' or position(chr(92) in d->>'target')>0) then return false; end if;
 if jsonb_typeof(d->'description') is distinct from 'array' or jsonb_array_length(d->'description') not between 1 and 30 then return false; end if;
 for p in select value from jsonb_array_elements(d->'description') loop
  if jsonb_typeof(p)<>'string' or length(btrim(p#>>'{}')) not between 1 and 10000 then return false; end if;
 end loop;
 if d?'image' then
  im:=d->'image';
  if jsonb_typeof(im) is distinct from 'object' or not(im ?& array['url','alt']) or exists(select 1 from jsonb_each(im) e where e.key not in ('url','alt') or jsonb_typeof(e.value)<>'string')
  or length(im->>'url')>2048 or (im->>'url') !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$' or position(chr(92) in im->>'url')>0 or length(btrim(im->>'alt')) not between 1 and 250 then return false; end if;
 end if;
 return true;
 exception when others then return false;
end $$;
revoke all on function private.career_valid_opening(jsonb) from public,anon,authenticated,service_role,console_backend;

create function private.website_job_openings() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg((published-'notificationEmail')||jsonb_build_object('id',id) order by updated_at desc,id),'[]'::jsonb)
 from (select id,published,updated_at from private.career_openings where status='published' order by updated_at desc,id limit 100) j
$$;
revoke all on function private.website_job_openings() from public,anon,authenticated,service_role,console_backend;
grant execute on function private.website_job_openings() to anon,authenticated;
create function public.website_job_openings() returns jsonb language sql stable security invoker set search_path='' as $$select private.website_job_openings()$$;
revoke all on function public.website_job_openings() from public,anon,authenticated,service_role,console_backend;
grant execute on function public.website_job_openings() to anon,authenticated;

create function private.console_career_openings(p_action text,p_id uuid default null,p_revision integer default null,p_data jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare gate jsonb; j private.career_openings; a private.career_job_applications; result jsonb; search text; offset_n integer; begin
 if auth.uid() is null then return '{"ok":false,"code":"access_denied"}'::jsonb; end if;
 gate:=private.console_request('self','',0);
 if not coalesce((gate->>'ok')::boolean,false) then return gate; end if;
 if not exists(select 1 from public.staff_members s join public.staff_permissions p on p.role=s.role where s.user_id=auth.uid() and s.active and s.role='owner' and p.page='careers' and p.access='full') then
  return '{"ok":false,"code":"access_denied"}'::jsonb;
 end if;
 search:=left(coalesce(p_data->>'search',''),80);
 offset_n:=greatest(0,least(coalesce((p_data->>'page')::integer,0),10000))*20;
 if p_action='list' then
  select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb)) into result from
   (select id,draft->>'title' as title,draft->>'location' as location,status,revision,updated_at,published is not null and published<>draft as has_changes,
     (select count(*) from private.career_job_applications ca where ca.opening_id=co.id) as applications
    from private.career_openings co where search='' or position(lower(search) in lower(draft->>'title'))>0 order by updated_at desc,id limit 21 offset offset_n)t;
 elsif p_action='get' then
  select to_jsonb(co) into result from private.career_openings co where co.id=p_id;
 elsif p_action in ('save','publish','close') then
  if p_action='save' and not private.career_valid_opening(p_data) then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
  if p_id is null then
   if p_action<>'save' then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
   insert into private.career_openings(draft) values(p_data) returning * into j;
  else
   select * into j from private.career_openings where id=p_id for update;
   if not found then return '{"ok":false,"code":"not_found"}'::jsonb; end if;
   if j.revision is distinct from p_revision then return '{"ok":false,"code":"conflict"}'::jsonb; end if;
   if p_action='save' then
    update private.career_openings set draft=p_data,revision=revision+1,updated_at=now() where id=p_id returning * into j;
   elsif p_action='publish' then
    if not private.career_valid_opening(j.draft) then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
    update private.career_openings set published=draft,status='published',revision=revision+1,updated_at=now() where id=p_id returning * into j;
   else
    update private.career_openings set published=null,status='closed',revision=revision+1,updated_at=now() where id=p_id returning * into j;
   end if;
  end if;
  result:=to_jsonb(j);
 elsif p_action='applications' then
  select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb)) into result from
   (select c.id,c.full_name,c.email,c.created_at,ca.opening_id,ca.opening_title,ca.review_status as status,ca.revision
    from private.career_job_applications ca join private.career_enquiries c on c.id=ca.enquiry_id
    where (p_id is null or ca.opening_id=p_id) and (coalesce(p_data->>'status','')='' or ca.review_status=p_data->>'status')
    and (search='' or position(lower(search) in lower(c.full_name||' '||c.email||' '||ca.opening_title))>0)
    order by c.created_at desc,c.id limit 21 offset offset_n)t;
 elsif p_action='application' then
  select jsonb_build_object('id',c.id,'full_name',c.full_name,'email',c.email,'location',c.location,'portfolio',c.portfolio,'message',c.message,'created_at',c.created_at,'consent_at',c.consent_at,'opening_title',ca.opening_title,'opening_id',ca.opening_id,'status',ca.review_status,'revision',ca.revision,'notification_status',n.status)
  into result from private.career_job_applications ca join private.career_enquiries c on c.id=ca.enquiry_id left join private.career_notifications n on n.enquiry_id=c.id and n.kind='staff' where c.id=p_id;
 elsif p_action='resume' then
  select jsonb_build_object('base64',encode(resume,'base64')) into result from private.career_job_applications where enquiry_id=p_id;
 elsif p_action='application_status' then
  if coalesce(p_data->>'status','') not in ('new','reviewing','shortlisted','contacted','rejected','archived') then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
  select * into a from private.career_job_applications where enquiry_id=p_id for update;
  if not found then return '{"ok":false,"code":"not_found"}'::jsonb; end if;
  if a.revision is distinct from p_revision then return '{"ok":false,"code":"conflict"}'::jsonb; end if;
  update private.career_job_applications set review_status=p_data->>'status',revision=revision+1 where enquiry_id=p_id returning jsonb_build_object('status',review_status,'revision',revision) into result;
 elsif p_action='general_list' then
  select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb)) into result from
   (select c.id,c.full_name,c.email,c.interest,c.location,c.status,c.revision,c.created_at,n.status as notification_status
    from private.career_enquiries c left join private.career_notifications n on n.enquiry_id=c.id and n.kind='staff'
    where not exists(select 1 from private.career_job_applications ca where ca.enquiry_id=c.id)
    and (search='' or position(lower(search) in lower(c.full_name||' '||c.email||' '||c.interest))>0)
    and (coalesce(p_data->>'status','')='' or c.status=p_data->>'status') order by c.created_at desc,c.id limit 21 offset offset_n)t;
 else return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
 if result is null then return '{"ok":false,"code":"not_found"}'::jsonb; end if;
 insert into public.staff_activity_log(staff_user_id,action,outcome,target_type,target_id) values(auth.uid(),'careers_'||p_action,'allowed','careers',p_id);
 return jsonb_build_object('ok',true,'data',result);
 exception when invalid_text_representation or numeric_value_out_of_range then return '{"ok":false,"code":"invalid_input"}'::jsonb;
end $$;
revoke all on function private.console_career_openings(text,uuid,integer,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function private.console_career_openings(text,uuid,integer,jsonb) to authenticated;
create function public.console_career_openings(p_action text,p_id uuid default null,p_revision integer default null,p_data jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select private.console_career_openings(p_action,p_id,p_revision,p_data)$$;
revoke all on function public.console_career_openings(text,uuid,integer,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function public.console_career_openings(text,uuid,integer,jsonb) to authenticated;

-- Delegate rate limiting, idempotency, consent, and queued delivery to the existing service.
create function private.website_careers_intake(p_action text,p_id uuid,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare j private.career_openings; prior private.career_enquiries; a private.career_job_applications; pdf bytea; result jsonb; entry jsonb; jobs jsonb:='[]'; begin
 if p_action='create_job' then
  if p_id is null or length(coalesce(p_data->>'resume','')) not between 8 and 2796204 then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
  pdf:=decode(p_data->>'resume','base64');
  if octet_length(pdf)<5 or octet_length(pdf)>2097152 or substring(pdf from 1 for 5)<>convert_to('%PDF-','UTF8') then return '{"ok":false,"code":"invalid_resume"}'::jsonb; end if;
  perform pg_advisory_xact_lock(hashtextextended('career-opening-request:'||p_id::text,0));
  select * into prior from private.career_enquiries where id=p_id;
  if found then
   select * into a from private.career_job_applications where enquiry_id=p_id;
   if found and prior.request_hash=p_data->>'request_hash' and a.opening_id=(p_data->>'opening_id')::uuid then return '{"ok":true,"code":"accepted"}'::jsonb; end if;
   return '{"ok":false,"code":"invalid_input"}'::jsonb;
  end if;
  select * into j from private.career_openings where id=(p_data->>'opening_id')::uuid and status='published' and published->>'method'='direct' for share;
  if not found then return '{"ok":false,"code":"opening_closed"}'::jsonb; end if;
  result:=private.website_careers_service('create',p_id,p_data-'resume'-'opening_id');
  if not coalesce((result->>'ok')::boolean,false) then return result; end if;
  insert into private.career_job_applications(enquiry_id,opening_id,opening_title,notification_email,resume)
   values(p_id,j.id,j.published->>'title',j.published->>'notificationEmail',pdf);
  return result;
 elsif p_action='claim' then
  result:=private.website_careers_service(p_action,p_id,p_data);
  if not coalesce((result->>'ok')::boolean,false) then return result; end if;
  for entry in select value from jsonb_array_elements(coalesce(result->'jobs','[]'::jsonb)) loop
   select ca.* into a from private.career_job_applications ca join private.career_notifications n on n.enquiry_id=ca.enquiry_id where n.id=(entry->>'id')::uuid;
   if found then
    entry:=entry||jsonb_build_object('opening_title',a.opening_title);
    if entry->>'kind'='staff' then entry:=entry||jsonb_build_object('recipient',a.notification_email); end if;
   end if;
   jobs:=jobs||jsonb_build_array(entry);
  end loop;
  return result||jsonb_build_object('jobs',jobs);
 else return private.website_careers_service(p_action,p_id,p_data); end if;
 exception when data_exception then return '{"ok":false,"code":"invalid_input"}'::jsonb;
end $$;
revoke all on function private.website_careers_intake(text,uuid,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function private.website_careers_intake(text,uuid,jsonb) to service_role;
create or replace function public.website_careers_service(p_action text,p_id uuid default null,p_data jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select private.website_careers_intake(p_action,p_id,p_data)$$;
revoke all on function public.website_careers_service(text,uuid,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function public.website_careers_service(text,uuid,jsonb) to service_role;
'*+/_~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
 then return false; end if;
 if d->>'method'='direct' and d->>'target'<>'' then return false; end if;
 if d->>'method'='email' and (length(d->>'target')>254 or (d->>'target') !~ '^[A-Za-z0-9.!@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') then return false; end if;
 if d->>'method'='external' and ((d->>'target') !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$' or position(chr(92) in d->>'target')>0) then return false; end if;
 if jsonb_typeof(d->'description') is distinct from 'array' or jsonb_array_length(d->'description') not between 1 and 30 then return false; end if;
 for p in select value from jsonb_array_elements(d->'description') loop
  if jsonb_typeof(p)<>'string' or length(btrim(p#>>'{}')) not between 1 and 10000 then return false; end if;
 end loop;
 if d?'image' then
  im:=d->'image';
  if jsonb_typeof(im) is distinct from 'object' or not(im ?& array['url','alt']) or exists(select 1 from jsonb_each(im) e where e.key not in ('url','alt') or jsonb_typeof(e.value)<>'string')
  or length(im->>'url')>2048 or (im->>'url') !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$' or position(chr(92) in im->>'url')>0 or length(btrim(im->>'alt')) not between 1 and 250 then return false; end if;
 end if;
 return true;
 exception when others then return false;
end $$;
revoke all on function private.career_valid_opening(jsonb) from public,anon,authenticated,service_role,console_backend;

create function private.website_job_openings() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg((published-'notificationEmail')||jsonb_build_object('id',id) order by updated_at desc,id),'[]'::jsonb)
 from (select id,published,updated_at from private.career_openings where status='published' order by updated_at desc,id limit 100) j
$$;
revoke all on function private.website_job_openings() from public,anon,authenticated,service_role,console_backend;
grant execute on function private.website_job_openings() to anon,authenticated;
create function public.website_job_openings() returns jsonb language sql stable security invoker set search_path='' as $$select private.website_job_openings()$$;
revoke all on function public.website_job_openings() from public,anon,authenticated,service_role,console_backend;
grant execute on function public.website_job_openings() to anon,authenticated;

create function private.console_career_openings(p_action text,p_id uuid default null,p_revision integer default null,p_data jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare gate jsonb; j private.career_openings; a private.career_job_applications; result jsonb; search text; offset_n integer; begin
 if auth.uid() is null then return '{"ok":false,"code":"access_denied"}'::jsonb; end if;
 gate:=private.console_request('self','',0);
 if not coalesce((gate->>'ok')::boolean,false) then return gate; end if;
 if not exists(select 1 from public.staff_members s join public.staff_permissions p on p.role=s.role where s.user_id=auth.uid() and s.active and s.role='owner' and p.page='careers' and p.access='full') then
  return '{"ok":false,"code":"access_denied"}'::jsonb;
 end if;
 search:=left(coalesce(p_data->>'search',''),80);
 offset_n:=greatest(0,least(coalesce((p_data->>'page')::integer,0),10000))*20;
 if p_action='list' then
  select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb)) into result from
   (select id,draft->>'title' as title,draft->>'location' as location,status,revision,updated_at,published is not null and published<>draft as has_changes,
     (select count(*) from private.career_job_applications ca where ca.opening_id=co.id) as applications
    from private.career_openings co where search='' or position(lower(search) in lower(draft->>'title'))>0 order by updated_at desc,id limit 21 offset offset_n)t;
 elsif p_action='get' then
  select to_jsonb(co) into result from private.career_openings co where co.id=p_id;
 elsif p_action in ('save','publish','close') then
  if p_action='save' and not private.career_valid_opening(p_data) then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
  if p_id is null then
   if p_action<>'save' then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
   insert into private.career_openings(draft) values(p_data) returning * into j;
  else
   select * into j from private.career_openings where id=p_id for update;
   if not found then return '{"ok":false,"code":"not_found"}'::jsonb; end if;
   if j.revision is distinct from p_revision then return '{"ok":false,"code":"conflict"}'::jsonb; end if;
   if p_action='save' then
    update private.career_openings set draft=p_data,revision=revision+1,updated_at=now() where id=p_id returning * into j;
   elsif p_action='publish' then
    if not private.career_valid_opening(j.draft) then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
    update private.career_openings set published=draft,status='published',revision=revision+1,updated_at=now() where id=p_id returning * into j;
   else
    update private.career_openings set published=null,status='closed',revision=revision+1,updated_at=now() where id=p_id returning * into j;
   end if;
  end if;
  result:=to_jsonb(j);
 elsif p_action='applications' then
  select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb)) into result from
   (select c.id,c.full_name,c.email,c.created_at,ca.opening_id,ca.opening_title,ca.review_status as status,ca.revision
    from private.career_job_applications ca join private.career_enquiries c on c.id=ca.enquiry_id
    where (p_id is null or ca.opening_id=p_id) and (coalesce(p_data->>'status','')='' or ca.review_status=p_data->>'status')
    and (search='' or position(lower(search) in lower(c.full_name||' '||c.email||' '||ca.opening_title))>0)
    order by c.created_at desc,c.id limit 21 offset offset_n)t;
 elsif p_action='application' then
  select jsonb_build_object('id',c.id,'full_name',c.full_name,'email',c.email,'location',c.location,'portfolio',c.portfolio,'message',c.message,'created_at',c.created_at,'consent_at',c.consent_at,'opening_title',ca.opening_title,'opening_id',ca.opening_id,'status',ca.review_status,'revision',ca.revision,'notification_status',n.status)
  into result from private.career_job_applications ca join private.career_enquiries c on c.id=ca.enquiry_id left join private.career_notifications n on n.enquiry_id=c.id and n.kind='staff' where c.id=p_id;
 elsif p_action='resume' then
  select jsonb_build_object('base64',encode(resume,'base64')) into result from private.career_job_applications where enquiry_id=p_id;
 elsif p_action='application_status' then
  if coalesce(p_data->>'status','') not in ('new','reviewing','shortlisted','contacted','rejected','archived') then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
  select * into a from private.career_job_applications where enquiry_id=p_id for update;
  if not found then return '{"ok":false,"code":"not_found"}'::jsonb; end if;
  if a.revision is distinct from p_revision then return '{"ok":false,"code":"conflict"}'::jsonb; end if;
  update private.career_job_applications set review_status=p_data->>'status',revision=revision+1 where enquiry_id=p_id returning jsonb_build_object('status',review_status,'revision',revision) into result;
 elsif p_action='general_list' then
  select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb)) into result from
   (select c.id,c.full_name,c.email,c.interest,c.location,c.status,c.revision,c.created_at,n.status as notification_status
    from private.career_enquiries c left join private.career_notifications n on n.enquiry_id=c.id and n.kind='staff'
    where not exists(select 1 from private.career_job_applications ca where ca.enquiry_id=c.id)
    and (search='' or position(lower(search) in lower(c.full_name||' '||c.email||' '||c.interest))>0)
    and (coalesce(p_data->>'status','')='' or c.status=p_data->>'status') order by c.created_at desc,c.id limit 21 offset offset_n)t;
 else return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
 if result is null then return '{"ok":false,"code":"not_found"}'::jsonb; end if;
 insert into public.staff_activity_log(staff_user_id,action,outcome,target_type,target_id) values(auth.uid(),'careers_'||p_action,'allowed','careers',p_id);
 return jsonb_build_object('ok',true,'data',result);
 exception when invalid_text_representation or numeric_value_out_of_range then return '{"ok":false,"code":"invalid_input"}'::jsonb;
end $$;
revoke all on function private.console_career_openings(text,uuid,integer,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function private.console_career_openings(text,uuid,integer,jsonb) to authenticated;
create function public.console_career_openings(p_action text,p_id uuid default null,p_revision integer default null,p_data jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select private.console_career_openings(p_action,p_id,p_revision,p_data)$$;
revoke all on function public.console_career_openings(text,uuid,integer,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function public.console_career_openings(text,uuid,integer,jsonb) to authenticated;

-- Delegate rate limiting, idempotency, consent, and queued delivery to the existing service.
create function private.website_careers_intake(p_action text,p_id uuid,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare j private.career_openings; prior private.career_enquiries; a private.career_job_applications; pdf bytea; result jsonb; entry jsonb; jobs jsonb:='[]'; begin
 if p_action='create_job' then
  if p_id is null or length(coalesce(p_data->>'resume','')) not between 8 and 2796204 then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
  pdf:=decode(p_data->>'resume','base64');
  if octet_length(pdf)>2097152 or substring(pdf from 1 for 5)<>convert_to('%PDF-','UTF8') then return '{"ok":false,"code":"invalid_resume"}'::jsonb; end if;
  perform pg_advisory_xact_lock(hashtextextended('career-opening-request:'||p_id::text,0));
  select * into prior from private.career_enquiries where id=p_id;
  if found then
   select * into a from private.career_job_applications where enquiry_id=p_id;
   if found and prior.request_hash=p_data->>'request_hash' and a.opening_id=(p_data->>'opening_id')::uuid then return '{"ok":true,"code":"accepted"}'::jsonb; end if;
   return '{"ok":false,"code":"invalid_input"}'::jsonb;
  end if;
  select * into j from private.career_openings where id=(p_data->>'opening_id')::uuid and status='published' and published->>'method'='direct' for share;
  if not found then return '{"ok":false,"code":"opening_closed"}'::jsonb; end if;
  result:=private.website_careers_service('create',p_id,p_data-'resume'-'opening_id');
  if not coalesce((result->>'ok')::boolean,false) then return result; end if;
  insert into private.career_job_applications(enquiry_id,opening_id,opening_title,notification_email,resume)
   values(p_id,j.id,j.published->>'title',j.published->>'notificationEmail',pdf);
  return result;
 elsif p_action='claim' then
  result:=private.website_careers_service(p_action,p_id,p_data);
  if not coalesce((result->>'ok')::boolean,false) then return result; end if;
  for entry in select value from jsonb_array_elements(coalesce(result->'jobs','[]'::jsonb)) loop
   select ca.* into a from private.career_job_applications ca join private.career_notifications n on n.enquiry_id=ca.enquiry_id where n.id=(entry->>'id')::uuid;
   if found then
    entry:=entry||jsonb_build_object('opening_title',a.opening_title);
    if entry->>'kind'='staff' then entry:=entry||jsonb_build_object('recipient',a.notification_email); end if;
   end if;
   jobs:=jobs||jsonb_build_array(entry);
  end loop;
  return result||jsonb_build_object('jobs',jobs);
 else return private.website_careers_service(p_action,p_id,p_data); end if;
 exception when data_exception then return '{"ok":false,"code":"invalid_input"}'::jsonb;
end $$;
revoke all on function private.website_careers_intake(text,uuid,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function private.website_careers_intake(text,uuid,jsonb) to service_role;
create or replace function public.website_careers_service(p_action text,p_id uuid default null,p_data jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select private.website_careers_intake(p_action,p_id,p_data)$$;
revoke all on function public.website_careers_service(text,uuid,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function public.website_careers_service(text,uuid,jsonb) to service_role;
'*+/_~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') then return false; end if;
 if d->>'method'='external' and ((d->>'target') !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$' or position(chr(92) in d->>'target')>0) then return false; end if;
 if jsonb_typeof(d->'description') is distinct from 'array' or jsonb_array_length(d->'description') not between 1 and 30 then return false; end if;
 for p in select value from jsonb_array_elements(d->'description') loop
  if jsonb_typeof(p)<>'string' or length(btrim(p#>>'{}')) not between 1 and 10000 then return false; end if;
 end loop;
 if d?'image' then
  im:=d->'image';
  if jsonb_typeof(im) is distinct from 'object' or not(im ?& array['url','alt']) or exists(select 1 from jsonb_each(im) e where e.key not in ('url','alt') or jsonb_typeof(e.value)<>'string')
  or length(im->>'url')>2048 or (im->>'url') !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$' or position(chr(92) in im->>'url')>0 or length(btrim(im->>'alt')) not between 1 and 250 then return false; end if;
 end if;
 return true;
 exception when others then return false;
end $$;
revoke all on function private.career_valid_opening(jsonb) from public,anon,authenticated,service_role,console_backend;

create function private.website_job_openings() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg((published-'notificationEmail')||jsonb_build_object('id',id) order by updated_at desc,id),'[]'::jsonb)
 from (select id,published,updated_at from private.career_openings where status='published' order by updated_at desc,id limit 100) j
$$;
revoke all on function private.website_job_openings() from public,anon,authenticated,service_role,console_backend;
grant execute on function private.website_job_openings() to anon,authenticated;
create function public.website_job_openings() returns jsonb language sql stable security invoker set search_path='' as $$select private.website_job_openings()$$;
revoke all on function public.website_job_openings() from public,anon,authenticated,service_role,console_backend;
grant execute on function public.website_job_openings() to anon,authenticated;

create function private.console_career_openings(p_action text,p_id uuid default null,p_revision integer default null,p_data jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare gate jsonb; j private.career_openings; a private.career_job_applications; result jsonb; search text; offset_n integer; begin
 if auth.uid() is null then return '{"ok":false,"code":"access_denied"}'::jsonb; end if;
 gate:=private.console_request('self','',0);
 if not coalesce((gate->>'ok')::boolean,false) then return gate; end if;
 if not exists(select 1 from public.staff_members s join public.staff_permissions p on p.role=s.role where s.user_id=auth.uid() and s.active and s.role='owner' and p.page='careers' and p.access='full') then
  return '{"ok":false,"code":"access_denied"}'::jsonb;
 end if;
 search:=left(coalesce(p_data->>'search',''),80);
 offset_n:=greatest(0,least(coalesce((p_data->>'page')::integer,0),10000))*20;
 if p_action='list' then
  select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb)) into result from
   (select id,draft->>'title' as title,draft->>'location' as location,status,revision,updated_at,published is not null and published<>draft as has_changes,
     (select count(*) from private.career_job_applications ca where ca.opening_id=co.id) as applications
    from private.career_openings co where search='' or position(lower(search) in lower(draft->>'title'))>0 order by updated_at desc,id limit 21 offset offset_n)t;
 elsif p_action='get' then
  select to_jsonb(co) into result from private.career_openings co where co.id=p_id;
 elsif p_action in ('save','publish','close') then
  if p_action='save' and not private.career_valid_opening(p_data) then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
  if p_id is null then
   if p_action<>'save' then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
   insert into private.career_openings(draft) values(p_data) returning * into j;
  else
   select * into j from private.career_openings where id=p_id for update;
   if not found then return '{"ok":false,"code":"not_found"}'::jsonb; end if;
   if j.revision is distinct from p_revision then return '{"ok":false,"code":"conflict"}'::jsonb; end if;
   if p_action='save' then
    update private.career_openings set draft=p_data,revision=revision+1,updated_at=now() where id=p_id returning * into j;
   elsif p_action='publish' then
    if not private.career_valid_opening(j.draft) then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
    update private.career_openings set published=draft,status='published',revision=revision+1,updated_at=now() where id=p_id returning * into j;
   else
    update private.career_openings set published=null,status='closed',revision=revision+1,updated_at=now() where id=p_id returning * into j;
   end if;
  end if;
  result:=to_jsonb(j);
 elsif p_action='applications' then
  select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb)) into result from
   (select c.id,c.full_name,c.email,c.created_at,ca.opening_id,ca.opening_title,ca.review_status as status,ca.revision
    from private.career_job_applications ca join private.career_enquiries c on c.id=ca.enquiry_id
    where (p_id is null or ca.opening_id=p_id) and (coalesce(p_data->>'status','')='' or ca.review_status=p_data->>'status')
    and (search='' or position(lower(search) in lower(c.full_name||' '||c.email||' '||ca.opening_title))>0)
    order by c.created_at desc,c.id limit 21 offset offset_n)t;
 elsif p_action='application' then
  select jsonb_build_object('id',c.id,'full_name',c.full_name,'email',c.email,'location',c.location,'portfolio',c.portfolio,'message',c.message,'created_at',c.created_at,'consent_at',c.consent_at,'opening_title',ca.opening_title,'opening_id',ca.opening_id,'status',ca.review_status,'revision',ca.revision,'notification_status',n.status)
  into result from private.career_job_applications ca join private.career_enquiries c on c.id=ca.enquiry_id left join private.career_notifications n on n.enquiry_id=c.id and n.kind='staff' where c.id=p_id;
 elsif p_action='resume' then
  select jsonb_build_object('base64',encode(resume,'base64')) into result from private.career_job_applications where enquiry_id=p_id;
 elsif p_action='application_status' then
  if coalesce(p_data->>'status','') not in ('new','reviewing','shortlisted','contacted','rejected','archived') then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
  select * into a from private.career_job_applications where enquiry_id=p_id for update;
  if not found then return '{"ok":false,"code":"not_found"}'::jsonb; end if;
  if a.revision is distinct from p_revision then return '{"ok":false,"code":"conflict"}'::jsonb; end if;
  update private.career_job_applications set review_status=p_data->>'status',revision=revision+1 where enquiry_id=p_id returning jsonb_build_object('status',review_status,'revision',revision) into result;
 elsif p_action='general_list' then
  select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb)) into result from
   (select c.id,c.full_name,c.email,c.interest,c.location,c.status,c.revision,c.created_at,n.status as notification_status
    from private.career_enquiries c left join private.career_notifications n on n.enquiry_id=c.id and n.kind='staff'
    where not exists(select 1 from private.career_job_applications ca where ca.enquiry_id=c.id)
    and (search='' or position(lower(search) in lower(c.full_name||' '||c.email||' '||c.interest))>0)
    and (coalesce(p_data->>'status','')='' or c.status=p_data->>'status') order by c.created_at desc,c.id limit 21 offset offset_n)t;
 else return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
 if result is null then return '{"ok":false,"code":"not_found"}'::jsonb; end if;
 insert into public.staff_activity_log(staff_user_id,action,outcome,target_type,target_id) values(auth.uid(),'careers_'||p_action,'allowed','careers',p_id);
 return jsonb_build_object('ok',true,'data',result);
 exception when invalid_text_representation or numeric_value_out_of_range then return '{"ok":false,"code":"invalid_input"}'::jsonb;
end $$;
revoke all on function private.console_career_openings(text,uuid,integer,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function private.console_career_openings(text,uuid,integer,jsonb) to authenticated;
create function public.console_career_openings(p_action text,p_id uuid default null,p_revision integer default null,p_data jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select private.console_career_openings(p_action,p_id,p_revision,p_data)$$;
revoke all on function public.console_career_openings(text,uuid,integer,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function public.console_career_openings(text,uuid,integer,jsonb) to authenticated;

-- Delegate rate limiting, idempotency, consent, and queued delivery to the existing service.
create function private.website_careers_intake(p_action text,p_id uuid,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare j private.career_openings; prior private.career_enquiries; a private.career_job_applications; pdf bytea; result jsonb; entry jsonb; jobs jsonb:='[]'; begin
 if p_action='create_job' then
  if p_id is null or length(coalesce(p_data->>'resume','')) not between 8 and 2796204 then return '{"ok":false,"code":"invalid_input"}'::jsonb; end if;
  pdf:=decode(p_data->>'resume','base64');
  if octet_length(pdf)>2097152 or substring(pdf from 1 for 5)<>convert_to('%PDF-','UTF8') then return '{"ok":false,"code":"invalid_resume"}'::jsonb; end if;
  perform pg_advisory_xact_lock(hashtextextended('career-opening-request:'||p_id::text,0));
  select * into prior from private.career_enquiries where id=p_id;
  if found then
   select * into a from private.career_job_applications where enquiry_id=p_id;
   if found and prior.request_hash=p_data->>'request_hash' and a.opening_id=(p_data->>'opening_id')::uuid then return '{"ok":true,"code":"accepted"}'::jsonb; end if;
   return '{"ok":false,"code":"invalid_input"}'::jsonb;
  end if;
  select * into j from private.career_openings where id=(p_data->>'opening_id')::uuid and status='published' and published->>'method'='direct' for share;
  if not found then return '{"ok":false,"code":"opening_closed"}'::jsonb; end if;
  result:=private.website_careers_service('create',p_id,p_data-'resume'-'opening_id');
  if not coalesce((result->>'ok')::boolean,false) then return result; end if;
  insert into private.career_job_applications(enquiry_id,opening_id,opening_title,notification_email,resume)
   values(p_id,j.id,j.published->>'title',j.published->>'notificationEmail',pdf);
  return result;
 elsif p_action='claim' then
  result:=private.website_careers_service(p_action,p_id,p_data);
  if not coalesce((result->>'ok')::boolean,false) then return result; end if;
  for entry in select value from jsonb_array_elements(coalesce(result->'jobs','[]'::jsonb)) loop
   select ca.* into a from private.career_job_applications ca join private.career_notifications n on n.enquiry_id=ca.enquiry_id where n.id=(entry->>'id')::uuid;
   if found then
    entry:=entry||jsonb_build_object('opening_title',a.opening_title);
    if entry->>'kind'='staff' then entry:=entry||jsonb_build_object('recipient',a.notification_email); end if;
   end if;
   jobs:=jobs||jsonb_build_array(entry);
  end loop;
  return result||jsonb_build_object('jobs',jobs);
 else return private.website_careers_service(p_action,p_id,p_data); end if;
 exception when data_exception then return '{"ok":false,"code":"invalid_input"}'::jsonb;
end $$;
revoke all on function private.website_careers_intake(text,uuid,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function private.website_careers_intake(text,uuid,jsonb) to service_role;
create or replace function public.website_careers_service(p_action text,p_id uuid default null,p_data jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select private.website_careers_intake(p_action,p_id,p_data)$$;
revoke all on function public.website_careers_service(text,uuid,jsonb) from public,anon,authenticated,service_role,console_backend;
grant execute on function public.website_careers_service(text,uuid,jsonb) to service_role;
