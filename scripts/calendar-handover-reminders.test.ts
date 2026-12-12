import {describe,it,expect} from 'vitest'
import {handoverCalendarReminderDates} from '../src/features/my-day/handover-calendar-reminders'
describe('Leave calendar reminders',()=>{
 it('schedules a handover due three days before leave and a briefing on return',()=>{
  expect(handoverCalendarReminderDates({starts_on:'2026-12-20',ends_on:'2026-12-31',status:'approved',handover_type:'leave'})).toEqual({handoverDue:'2026-12-17',returnBriefing:'2026-12-31'})
 })
 it('handles month and year boundaries correctly',()=>{
  expect(handoverCalendarReminderDates({starts_on:'2027-01-02',ends_on:'2027-01-14',status:'pending',handover_type:'leave'})).toEqual({handoverDue:'2026-12-30',returnBriefing:'2027-01-14'})
 })
 it('does not create entries for drafts or exit handovers',()=>{
  expect(handoverCalendarReminderDates({starts_on:'2026-12-20',ends_on:'2026-12-31',status:'draft',handover_type:'leave'})).toBeNull()
  expect(handoverCalendarReminderDates({starts_on:'2026-12-20',ends_on:'2026-12-31',status:'approved',handover_type:'exit'})).toBeNull()
 })
})
