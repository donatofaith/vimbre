-- Website Pages CMS. Private storage, owner-only writes, public reads of published snapshots.
create table if not exists private.website_pages (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 draft jsonb not null,
 published jsonb,
 status text not null default 'draft' check (status in ('draft','published','archived')),
 revision integer not null default 1,
 first_published_at timestamptz,
 published_updated_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint website_pages_published_status check (status <> 'published' or published is not null)
);
alter table private.website_pages enable row level security;
revoke all on private.website_pages from public, anon, authenticated;

create or replace function private.website_page_valid(p jsonb)
returns boolean language plpgsql immutable set search_path = '' as $fn$
declare section jsonb; image jsonb; part jsonb; slug text;
begin
 if p is null or jsonb_typeof(p)<>'object' or octet_length(p::text)>160000 then return false;end if;
 slug:=p->>'slug';
 if slug is null or length(slug)>100 or slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    or slug=any(array['app','api','auth','blog','careers','pricing','login','signup','join','forgot','reset-password','faq','how-it-works','integrations','tour','contact','privacy','terms','competition-terms','for-companies','for-founders','for-individuals','cyber-monday','role-guide','handover-share','demo','walkthrough','assets','templates','robots','sitemap','llms','favicon','index','admin']) then return false;end if;
 if length(btrim(coalesce(p->>'title',''))) not between 3 and 180
    or length(btrim(coalesce(p->>'description',''))) not between 20 and 500 then return false;end if;
 if length(coalesce(p->>'seoTitle',''))>180 or length(coalesce(p->>'metaDescription',''))>500 then return false;end if;
 if coalesce(p->>'robots','index,follow') not in ('index,follow','index,nofollow','noindex,follow','noindex,nofollow') then return false;end if;
 if coalesce(p->>'canonical','')<>'' and p->>'canonical'<>'https://vimbre.com/'||slug then return false;end if;
 if coalesce(jsonb_typeof(p->'showHeader'),'boolean')<>'boolean' or coalesce(jsonb_typeof(p->'showFooter'),'boolean')<>'boolean'
 or coalesce(jsonb_typeof(p->'includeInSitemap'),'boolean')<>'boolean' then return false;end if;
 if coalesce(length(p->>'navigationLabel'),0)>45 then return false;end if;
 if jsonb_typeof(p->'sections')<>'array' or jsonb_array_length(p->'sections') not between 1 and 30 then return false;end if;
 if p ? 'featuredImage' and jsonb_typeof(p->'featuredImage')<>'null' then
  image:=p->'featuredImage';
  if jsonb_typeof(image)<>'object' or image->>'url' !~ '^https://[^[:space:]]+$'
     or length(coalesce(image->>'url',''))>2048 or length(btrim(coalesce(image->>'alt',''))) not between 1 and 250 then return false;end if;
 end if;
 for section in select value from jsonb_array_elements(p->'sections') loop
  if jsonb_typeof(section)<>'object' or length(btrim(coalesce(section->>'heading',''))) not between 2 and 200 then return false;end if;
  if jsonb_typeof(section->'paragraphs')<>'array' or jsonb_array_length(section->'paragraphs')>30 then return false;end if;
  if section ? 'image' and jsonb_typeof(section->'image')<>'null' then
    image:=section->'image';
    if jsonb_typeof(image)<>'object' or image->>'url' !~ '^https://[^[:space:]]+$'
       or length(coalesce(image->>'url',''))>2048 or length(btrim(coalesce(image->>'alt',''))) not between 1 and 250 then return false;end if;
  end if;
  if jsonb_array_length(section->'paragraphs')=0 and (not(section ? 'image') or jsonb_typeof(section->'image')='null') then return false;end if;
  for part in select value from jsonb_array_elements(section->'paragraphs') loop
    if jsonb_typeof(part)<>'string' or length(part#>>'{}')>10000 then return false;end if;
  end loop;
 end loop;
 return true;
exception when others then return false;
end$fn$;

create or replace function private.console_pages(p_action text, p_id uuid default null, p_revision integer default null, p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare gate jsonb; row private.website_pages; result jsonb; term text; skip integer;
begin
 gate:=private.console_request('self','',0);
 if not coalesce((gate->>'ok')::boolean,false) then return gate;end if;
 if not exists(select 1 from public.staff_members where user_id=auth.uid() and active and removed_at is null and role='owner')
 then return jsonb_build_object('ok',false,'code','access_denied');end if;
 if p_action='list' then
   term:=left(coalesce(p_data->>'search',''),80);
   skip:=greatest(0,least(coalesce((p_data->>'page')::integer,0),1000))*20;
   select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb)) into result
    from (select id,slug,draft->>'title' as title,status,revision,updated_at,published is not null and draft<>published as has_changes
      from private.website_pages where term='' or position(lower(term) in lower(draft->>'title'))>0
      order by updated_at desc,id limit 21 offset skip) p;
 elsif p_action='get' then select to_jsonb(q) into result from private.website_pages q where id=p_id;
 elsif p_action in('save','publish','unpublish','archive') then
   if p_action='save' and not private.website_page_valid(p_data) then return jsonb_build_object('ok',false,'code','invalid_input');end if;
   if p_id is null then
     if p_action<>'save' then return jsonb_build_object('ok',false,'code','invalid_input');end if;
     insert into private.website_pages(slug,draft) values (p_data->>'slug',p_data) returning * into row;
   else
     select * into row from private.website_pages where id=p_id for update;
     if not found then return jsonb_build_object('ok',false,'code','not_found');end if;
     if row.revision is distinct from p_revision then return jsonb_build_object('ok',false,'code','conflict');end if;
     if p_action='save' then
       if row.first_published_at is not null and row.slug<>p_data->>'slug' then return jsonb_build_object('ok',false,'code','slug_locked');end if;
       update private.website_pages set slug=p_data->>'slug',draft=p_data,revision=revision+1,updated_at=now() where id=p_id returning * into row;
     elsif p_action='publish' then
       if not private.website_page_valid(row.draft) then return jsonb_build_object('ok',false,'code','invalid_input');end if;
       update private.website_pages set published=draft,status='published',revision=revision+1,first_published_at=coalesce(first_published_at,now()),published_updated_at=now(),updated_at=now() where id=p_id returning * into row;
     else
       update private.website_pages set published=null,status=case when p_action='archive' then 'archived' else 'draft' end,revision=revision+1,updated_at=now() where id=p_id returning * into row;
     end if;
   end if;
   result:=to_jsonb(row);
 else return jsonb_build_object('ok',false,'code','invalid_input');end if;
 insert into public.staff_activity_log(staff_user_id,action,outcome,target_type,target_id)
 values(auth.uid(),'pages_'||p_action,'allowed','website_page',coalesce(p_id,(result->>'id')::uuid));
 return jsonb_build_object('ok',true,'data',result);
exception when unique_violation then return jsonb_build_object('ok',false,'code','slug_exists');
 when invalid_text_representation or numeric_value_out_of_range then return jsonb_build_object('ok',false,'code','invalid_input');
end$fn$;

create or replace function public.console_pages(p_action text,p_id uuid default null,p_revision integer default null,p_data jsonb default '{}'::jsonb)
returns jsonb language sql set search_path='' as $fn$
 select private.console_pages(p_action,p_id,p_revision,p_data)
$fn$;
revoke all on function public.console_pages(text,uuid,integer,jsonb) from public,anon;
grant execute on function public.console_pages(text,uuid,integer,jsonb) to authenticated;

create or replace function private.website_pages(p_slug text default null)
returns jsonb language sql stable security definer set search_path='' as $fn$
 select case when p_slug is null then
   coalesce((select jsonb_agg(published||jsonb_build_object('slug',slug,'modified',coalesce(published_updated_at,first_published_at,updated_at)::date::text) order by slug)
      from private.website_pages where status='published'), '[]'::jsonb)
 else (select published||jsonb_build_object('slug',slug,'modified',coalesce(published_updated_at,first_published_at,updated_at)::date::text)
      from private.website_pages where status='published' and slug=p_slug) end
$fn$;
create or replace function public.website_pages(p_slug text default null)
returns jsonb language sql stable set search_path='' as $fn$
 select private.website_pages(p_slug)
$fn$;
revoke all on function public.website_pages(text) from public;
grant execute on function public.website_pages(text) to anon,authenticated;
