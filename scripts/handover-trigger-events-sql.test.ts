import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {it,expect} from 'vitest'

const sql=(path:string)=>readFileSync(new URL(path,import.meta.url),'utf8')
it('keeps external handover trigger events idempotent and private',async()=>{
 const db=new PGlite()
 try{
  await db.exec(`
   create schema private; create role authenticated; create role anon;
   create table public.companies(id uuid primary key);
   create table public.handover_trigger_rules(id uuid primary key);
   insert into public.companies values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  `)
  await db.exec(sql('../supabase/migrations/20261209211000_handover_trigger_events.sql'))
  await db.exec(`insert into public.handover_trigger_events(company_id,owner_id,trigger_type,external_event_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','calendar_leave','outlook-event-1')`)
  await expect(db.exec(`insert into public.handover_trigger_events(company_id,owner_id,trigger_type,external_event_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','calendar_leave','outlook-event-1')`)).rejects.toThrow()
  await db.exec('set role authenticated')
  const rows=await db.query('select * from public.handover_trigger_events')
  expect(rows.rows).toEqual([])
 }finally{await db.close()}
})
