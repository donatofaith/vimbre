import {describe,expect,it} from 'vitest'
import {placeChatMessageMenu} from './chat-menu-position'
describe('chat actions menu viewport boundaries',()=>{
 it('flips above a message near the bottom',()=>{
  const p=placeChatMessageMenu({top:670,bottom:714,right:330},{width:210,height:246},{width:375,height:740})
  expect(p.top).toBe(416);expect(p.left).toBe(120)
 })
 it('remains visible when the message is near the top left',()=>{
  const p=placeChatMessageMenu({top:12,bottom:48,right:110},{width:210,height:246},{width:375,height:740})
  expect(p.top).toBe(56);expect(p.left).toBe(8)
 })
 it('scrolls inside a short visual viewport rather than clipping behind the composer',()=>{
  const p=placeChatMessageMenu({top:90,bottom:130,right:320},{width:210,height:400},{width:320,height:270})
  expect(p.top).toBe(8);expect(p.left).toBe(102);expect(p.maxHeight).toBe(254)
 })
})
