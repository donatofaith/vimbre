import {describe,expect,it} from 'vitest'
import {generalMailHtml} from './general-email'

describe('My Day email layout',()=>{
 it('keeps the existing message and Vimbre action in a branded card',()=>{
  const html=generalMailHtml('Daily briefing','Your plan is ready.\n\nOpen My Day.')
  expect(html).toContain('Daily briefing')
  expect(html).toContain('Your plan is ready.')
  expect(html).toContain('https://vimbre.com/favicon-192.png')
  expect(html).toContain('https://vimbre.com/app')
  expect(html).not.toContain('supabase.co')
 })
 it('escapes message content',()=>{
  const html=generalMailHtml('<script>','<img src=x onerror=alert(1)>')
  expect(html).not.toContain('<script>')
  expect(html).not.toContain('<img src=x')
 })
})
