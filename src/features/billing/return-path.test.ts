import {it,expect,vi} from 'vitest'
import {billingReturnPath} from './return-path'
it('preserves only a known plan across authentication',()=>{expect(billingReturnPath('?plan=growth')).toBe('/app/billing?plan=growth');expect(billingReturnPath('?plan=https://evil.invalid')).toBe('/app');expect(billingReturnPath('?plan=enterprise','/app?task=safe')).toBe('/app?task=safe')})

import {billingSignupCallback} from './return-path'
it('new signup confirms into billing and preserves its selected plan',()=>{expect(billingSignupCallback('https://vimbre.com','?plan=growth')).toBe('https://vimbre.com/auth/callback?flow=signup&plan=growth');expect(billingReturnPath('?flow=signup')).toBe('/app');expect(billingReturnPath('?flow=signup&plan=growth')).toBe('/app/billing?plan=growth')})

it('retains campaign preview for signup, sign-in and plan selection',()=>{
 const saved=new Map<string,string>()
 vi.stubGlobal('window',{
  location:{hostname:'vimbre-preview.vercel.app',search:'?cyber_preview=1'},
  sessionStorage:{getItem:(key:string)=>saved.get(key)??null,setItem:(key:string,val:string)=>{saved.set(key,val)}}
 })
 try{
  expect(billingReturnPath('?cyber_preview=1')).toBe('/app?cyber_preview=1')
  expect(billingReturnPath('')).toBe('/app?cyber_preview=1')
  expect(billingReturnPath('?plan=growth')).toBe('/app/billing?plan=growth&cyber_preview=1')
  expect(billingSignupCallback('https://vimbre-preview.vercel.app','?plan=starter')).toBe('https://vimbre-preview.vercel.app/auth/callback?flow=signup&cyber_preview=1&plan=starter')
 }finally{vi.unstubAllGlobals()}
})
