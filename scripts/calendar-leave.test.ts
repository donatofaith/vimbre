import {it,expect} from 'vitest'
import {leaveEvents} from '../supabase/functions/capture-connect/leave'

it('keeps only clear leave events and discards ordinary event content',()=>{
 expect(leaveEvents([
  {id:'one',subject:'Annual leave',showAs:'oof',start:{dateTime:'2026-12-20T00:00:00Z'},end:{dateTime:'2026-12-25T00:00:00Z'}},
  {id:'two',subject:'Board meeting',showAs:'busy',start:{dateTime:'2026-12-20T09:00:00Z'},end:{dateTime:'2026-12-20T10:00:00Z'}},
 ])).toEqual([{id:'one',start:'2026-12-20T00:00:00.000Z',end:'2026-12-25T00:00:00.000Z',kind:'calendar_leave'}])
})
it('fails closed for malformed calendar responses',()=>expect(()=>leaveEvents({value:[]})).toThrow('calendar_unavailable'))
