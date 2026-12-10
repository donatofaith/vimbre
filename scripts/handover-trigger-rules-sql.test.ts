import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {it,expect} from 'vitest'

const company='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const admin='11111111-1111-4111-8111-111111111111'
const employee='22222222-2222-4222-8222-222222222222'
const migration=readFileSync(new URL('../supabase/migrations/20261209210000_handover_trigger_rules.sql',import.meta.url),'utf8')

it('scopes handover trigger rules and protects their identity',async()=>{
 const db=new PGlite()
 try{
  await db.exec(`
   create schema auth;create schema private;create role authenticated;create role anon;
   grant usage on schema auth,private to authenticated;
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.uid',true),'')::uuid$$;
   create table public.companies(id uuid primary key);
   create table public.profiles(id uuid,company_id uuid,role text,primary key(id,company_id));
   create function private.current_company_id() returns uuid language sql stable security definer as $$select company_id from public.profiles where id=auth.uid() limit 1$$;
   create function private.current_role() returns text language sql stable security definer as $$select role from public.profiles where id=auth.uid() limit 1$$;
   insert into public.companies values ('${company}');
   insert into public.profiles values ('${admin}','${company}','hr_admin'),('${employee}','${company}','employee');
  `)
  await db.exec(migration)
  await db.exec(`select set_config('app.uid','${admin}',false);set role authenticated`)
  await db.exec(`insert into public.handover_trigger_rules(company_id,trigger_type,created_by) values ('${company}','calendar_leave','${admin}')`)
  const rows=await db.query<{trigger_type:string;enabled:boolean}>('select trigger_type,enabled from public.handover_trigger_rules')
  expect(rows.rows).toEqual([{trigger_type:'calendar_leave',enabled:false}])
  await expect(db.exec(`update public.handover_trigger_rules set trigger_type='leave_system'`)).rejects.toThrow()
  await db.exec(`reset role;select set_config('app.uid','${employee}',false);set role authenticated`)
  await expect(db.exec(`insert into public.handover_trigger_rules(company_id,trigger_type,created_by) values ('${company}','employment_end','${employee}')`)).rejects.toThrow()
 }finally{await db.close()}
})
