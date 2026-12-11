import {describe,it,expect,vi} from 'vitest'
import {listExternalCalendar,writeExternalCalendar} from '../supabase/functions/capture-connect/calendar-sync'
const base={access_token:'test',calendar:true,calendar_write:true}
const local={id:'11111111-1111-4111-8111-111111111111',title:'Discuss requirements',details:'Agreed scope',starts_at:'2026-12-20T10:00:00Z',ends_at:'2026-12-20T11:00:00Z'}
describe('Calendar adapter boundaries',()=>{
 it('requires explicit calendar-write consent before a remote mutation',async()=>{
  const request=vi.fn()
  await expect(writeExternalCalendar('outlook',{...base,calendar_write:false},local,null,null,request)).rejects.toThrow('calendar_permission')
  expect(request).not.toHaveBeenCalled()
 })
 it('uses only fixed Google API endpoints and deterministic IDs',async()=>{
  const request=vi.fn(async (_url:string,init:RequestInit)=>new Response(JSON.stringify({id:'vimbre11111111111141118111111111111111',etag:'abc'}),{status:200}))
  const result=await writeExternalCalendar('gcal',base,local,null,null,request)
  expect(result.id).toContain('vimbre')
  expect(request.mock.calls[0][0]).toBe('https://www.googleapis.com/calendar/v3/calendars/primary/events')
  const body=JSON.parse(String(request.mock.calls[0][1].body))
  expect(body.summary).toBe(local.title)
  expect(body.extendedProperties.private.vimbreId).toBe(local.id)
  expect(body.attendees).toBeUndefined()
 })
 it('refuses blind remote overwrites or stale versions',async()=>{
  const fetcher=vi.fn(async()=>new Response('',{status:412}))
  await expect(writeExternalCalendar('outlook',base,local,'remote1',null,fetcher)).rejects.toThrow('calendar_conflict')
  expect(fetcher).not.toHaveBeenCalled()
  await expect(writeExternalCalendar('outlook',base,local,'remote1','etag-old',fetcher)).rejects.toThrow('calendar_conflict')
 })
 it('lists only valid timed events and rejects truncated provider responses',async()=>{
  const events=await listExternalCalendar('gcal',base,'2026-12-01T00:00:00Z','2026-12-31T00:00:00Z',async()=>new Response(JSON.stringify({items:[{id:'e1',summary:'Meeting',start:{dateTime:'2026-12-12T10:00:00Z'},end:{dateTime:'2026-12-12T11:00:00Z'}},{id:'allday',start:{date:'2026-12-12'},end:{date:'2026-12-13'}}]})))
  expect(events.map(x=>x.id)).toEqual(['e1'])
  await expect(listExternalCalendar('gcal',base,'2026-12-01T00:00:00Z','2026-12-31T00:00:00Z',async()=>new Response(JSON.stringify({items:[],nextPageToken:'page2'})))).rejects.toThrow('calendar_unavailable')
 })
})
