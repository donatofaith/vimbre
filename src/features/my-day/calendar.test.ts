import {describe,it,expect} from 'vitest'
import {calendarMonthDays,calendarMonthRange,calendarDay,calendarDateTime} from './calendar-utils'
describe('calendar date presentation',()=>{
 it('starts on Monday and displays a full 6-week grid',()=>{
  const days=calendarMonthDays(2026,10)
  expect(days).toHaveLength(42)
  expect(days[0].date).toBe('2026-10-26')
  expect(days[0].current).toBe(false)
  expect(days[6].date).toBe('2026-11-01')
 })
 it('handles the year boundary without losing previous and next month dates',()=>{
  expect(calendarMonthRange(2026,11).from).toBe('2026-11-30')
  expect(calendarMonthRange(2026,11).to).toBe('2027-01-10')
 })
 it('shows event dates in the workspace timezone',()=>{
  expect(calendarDay('2026-11-18T23:30:00.000Z','Africa/Lagos')).toBe('2026-11-19')
  expect(calendarDay('2026-11-18T23:30:00.000Z','UTC')).toBe('2026-11-18')
 })
 it('rejects invalid datetime input',()=>expect(calendarDateTime('bad')).toBe(''))
})
