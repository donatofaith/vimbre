import {describe,it,expect} from 'vitest'
import {forwardingAvailable} from './capture-source-availability'
describe('Capture forwarding gate',()=>{
 it('needs both the company setting and a verified server-issued address',()=>{
  expect(forwardingAvailable(false,null)).toBe(false)
  expect(forwardingAvailable(true,null)).toBe(false)
  expect(forwardingAvailable(false,'verified@capture.example')).toBe(false)
  expect(forwardingAvailable(true,'verified@capture.example')).toBe(true)
 })
})
