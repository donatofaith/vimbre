import {describe,it,expect,vi} from 'vitest'
import {reconcileTwoWeekCalendar,type SyncRow} from '../supabase/functions/capture-connect/calendar-sync-workflow'
import type {ExternalCalendarEvent} from '../supabase/functions/capture-connect/calendar-sync'
const start='2026-12-11T00:00:00.000Z',end='2026-12-25T00:00:00.000Z'
const tokens={access_token:'test',calendar:true,calendar_write:true}
const row:SyncRow={id:'11111111-1111-4111-8111-111111111111',title:'Vimbre review',details:'Plan',starts_at:'2026-12-15T10:00:00.000Z',ends_at:'2026-12-15T11:00:00.000Z',updated_at:'2026-12-10T09:00:00.000Z',cancelled_at:null,external_id:null,external_etag:null,origin:null,synced_at:null}
const remote:ExternalCalendarEvent={id:'external1',etag:'v1',title:'Provider meeting',details:'Agenda',starts_at:'2026-12-13T10:00:00.000Z',ends_at:'2026-12-13T11:00:00.000Z',is_cancelled:false}
describe('Two week calendar sync',()=>{
 it('imports remote meetings and publishes local events only with explicit consent',async()=>{
  const save=vi.fn(async()=>({state:'imported'}))
  const request=vi.fn(async()=>new Response(JSON.stringify({id:'remote-new',changeKey:'v1'}),{status:200}))
  const result=await reconcileTwoWeekCalendar('outlook',tokens,start,end,[row],[remote],save,request)
  expect(result).toMatchObject({imported:1,exported:1,failed:0,conflicts:0})
  expect(save.mock.calls.map(call=>call[0])).toEqual(['import','linked'])
  expect(request.mock.calls[0][1]?.method).toBe('POST')
 })
 it('does not mutate either service without write permission',async()=>{
  const save=vi.fn(),request=vi.fn()
  await expect(reconcileTwoWeekCalendar('outlook',{...tokens,calendar_write:false},start,end,[row],[remote],save,request)).rejects.toThrow('calendar_permission')
  expect(save).not.toHaveBeenCalled()
  expect(request).not.toHaveBeenCalled()
 })
 it('does not overwrite simultaneous changes',async()=>{
  const save=vi.fn(),request=vi.fn()
  const linked={...row,external_id:'external1',external_etag:'v0',synced_at:'2026-12-10T08:00:00.000Z'}
  const result=await reconcileTwoWeekCalendar('outlook',tokens,start,end,[linked],[remote],save,request)
  expect(result.conflicts).toBe(1)
  expect(save).not.toHaveBeenCalled()
  expect(request).not.toHaveBeenCalled()
 })
 it('uses the linked remote ETag when pushing a local edit',async()=>{
  const save=vi.fn(async()=>({state:'updated'}))
  const request=vi.fn(async()=>new Response(JSON.stringify({id:'external1',changeKey:'v2'}),{status:200}))
  const linked={...row,external_id:'external1',external_etag:'v1',synced_at:'2026-12-10T08:00:00.000Z'}
  const result=await reconcileTwoWeekCalendar('outlook',tokens,start,end,[linked],[remote],save,request)
  expect(result.updated).toBe(1)
  expect((request.mock.calls[0][1]?.headers as Record<string,string>)['If-Match']).toBe('v1')
  expect(save).toHaveBeenCalledWith('updated',expect.objectContaining({event_id:row.id,external_id:'external1',etag:'v2'}))
 })
 it('never deletes cancelled remote events or resurrects missing links',async()=>{
  const save=vi.fn(),request=vi.fn()
  const linked={...row,external_id:'external1',external_etag:'v1',synced_at:'2026-12-10T08:00:00.000Z'}
  const result=await reconcileTwoWeekCalendar('outlook',tokens,start,end,[linked],[{...remote,is_cancelled:true}],save,request)
  expect(result.conflicts).toBe(1)
  expect(request).not.toHaveBeenCalled()
 })
})

it('recovers a previous remote create without duplicating the event',async()=>{
 const save=vi.fn(async()=>({state:'linked'})),request=vi.fn()
 const remoteEvent={...remote,id:'remote-one',title:row.title,vimbre_id:row.id}
 const result=await reconcileTwoWeekCalendar('outlook',tokens,start,end,[row],[remoteEvent],save,request)
 expect(save).toHaveBeenCalledWith('linked',expect.objectContaining({event_id:row.id,external_id:'remote-one'}))
 expect(result.exported).toBe(0)
 expect(request).not.toHaveBeenCalled()
})
