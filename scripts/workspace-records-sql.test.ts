import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {it,expect} from 'vitest'

const companyA='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const companyB='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const memberA='11111111-1111-4111-8111-111111111111'
const memberB='22222222-2222-4222-8222-222222222222'
const capture='33333333-3333-4333-8333-333333333333'
const draft='44444444-4444-4444-8444-444444444444'
const action='55555555-5555-4555-8555-555555555555'
const sql=(path:string)=>readFileSync(new URL(path,import.meta.url),'utf8')

it('keeps Capture tags scoped and preserves items when a Record is deleted',async()=>{
 const db=new PGlite()
 try{
  await db.exec(`
   create schema auth;create schema private;
   create role authenticated;create role anon;grant usage on schema auth,private to authenticated;
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.uid',true),'')::uuid$$;
   create table public.companies(id uuid primary key);
   create table public.profiles(id uuid,company_id uuid,department_id uuid,role text,active boolean,primary key(id,company_id));
   create table public.departments(id uuid,company_id uuid,primary key(id,company_id));
   create table public.actions(id uuid primary key,company_id uuid not null,owner_id uuid,status text not null default 'open');
   create table public.decisions(id uuid primary key,company_id uuid not null,owner_id uuid,status text not null default 'live');
   create table public.captures(id uuid primary key,company_id uuid,owner_id uuid);
   create table public.capture_items(id uuid primary key,capture_id uuid,company_id uuid,owner_id uuid,status text,version integer not null default 1,action_id uuid,decision_id uuid);
   create function private.current_company_id() returns uuid language sql stable security definer as $$select company_id from public.profiles where id=auth.uid() and active limit 1$$;
   create function private.current_role() returns text language sql stable security definer as $$select role from public.profiles where id=auth.uid() and active limit 1$$;
   create function private.current_department_id() returns uuid language sql stable security definer as $$select department_id from public.profiles where id=auth.uid() and active limit 1$$;
   create function private.can_read_role(p_owner uuid) returns boolean language sql stable security definer as $$select p_owner=auth.uid()$$;
   insert into public.companies values ('${companyA}'),('${companyB}');
   insert into public.profiles values ('${memberA}','${companyA}',null,'hr_admin',true),('${memberB}','${companyB}',null,'employee',true);
   insert into public.actions(id,company_id,owner_id) values ('${action}','${companyA}','${memberA}');
   insert into public.captures values ('${capture}','${companyA}','${memberA}');
   insert into public.capture_items(id,capture_id,company_id,owner_id,status,action_id) values ('${draft}','${capture}','${companyA}','${memberA}','pending','${action}');
  `)
  await db.exec(sql('../supabase/migrations/20261209120000_workspace_records_foundation.sql'))
  await db.exec(sql('../supabase/migrations/20261209121000_capture_workspace_record_tags.sql'))
  await db.exec(`select set_config('app.uid','${memberA}',false)`)
  const created=await db.query<{id:string}>(`insert into public.workspace_records(company_id,name,type,created_by) values ('${companyA}','Acme','client','${memberA}') returning id`)
  const record=created.rows[0].id
  await db.query('select public.capture_workspace_record($1,$2,$3)',[capture,[draft],record])
  await db.exec(`update public.capture_items set status='confirmed' where id='${draft}'`)
  const tagged=await db.query<{record_id:string}>(`select record_id from public.actions where id='${action}'`)
  expect(tagged.rows[0].record_id).toBe(record)
  const other=await db.query<{id:string}>(`insert into public.workspace_records(company_id,name,type,created_by) values ('${companyB}','Other','client','${memberB}') returning id`)
  await expect(db.query(`update public.actions set record_id=$1 where id=$2`,[other.rows[0].id,action])).rejects.toThrow()
  await db.exec('set role authenticated')
  const visible=await db.query<{id:string}>('select id from public.workspace_records order by id')
  expect(visible.rows.map(row=>row.id)).toEqual([record])
  await db.exec('reset role')
  await db.query('delete from public.workspace_records where id=$1',[record])
  const preserved=await db.query<{record_id:string|null}>(`select record_id from public.actions where id='${action}'`)
  expect(preserved.rows).toEqual([{record_id:null}])
 }finally{await db.close()}
})
