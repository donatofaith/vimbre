import { describe, expect, it } from 'vitest'
import { canEditMessage } from './chat-types'

describe('chat message editing eligibility',()=>{
 const message={sender_id:'alice',created_at:'2026-11-18T10:00:00.000Z'}
 const sent=Date.parse(message.created_at)
 it('allows its sender for 30 minutes',()=>{
  expect(canEditMessage(message,'alice',sent)).toBe(true)
  expect(canEditMessage(message,'alice',sent+29*60_000+59999)).toBe(true)
 })
 it('blocks other senders, future timestamps and expired edits',()=>{
  expect(canEditMessage(message,'bob',sent+1)).toBe(false)
  expect(canEditMessage(message,'alice',sent-1)).toBe(false)
  expect(canEditMessage(message,'alice',sent+30*60_000)).toBe(false)
 })
 it('rejects invalid timestamps and missing viewer',()=>{
  expect(canEditMessage({...message,created_at:'invalid'},'alice',sent)).toBe(false)
  expect(canEditMessage(message,undefined,sent)).toBe(false)
 })
})
