import {describe,expect,it} from 'vitest'
import {publishedLlms} from '../server/public-llms.mjs'
const row=(slug:string,title=slug)=>({slug,title,description:'Public content'})
describe('automatic published llms index',()=>{
 it('preserves editorial content and includes pages and posts once',()=>{
  const base='# Vimbre\n\n- [Already](https://vimbre.com/existing)\n'
  const result=publishedLlms(base,[row('existing'),row('new-page'),row('new-page')],[row('new-post')])
  expect(result).toContain(base.trim())
  expect(result).toContain('https://vimbre.com/new-page)')
  expect(result).toContain('https://vimbre.com/blog/new-post)')
  expect(result.match(/vimbre\.com\/new-page\)/g)).toHaveLength(1)
  expect(publishedLlms(result,[],[])).not.toContain('new-page')
 })
 it('excludes noindex, redirected and malformed slugs',()=>{
  const result=publishedLlms('# Vimbre',[{...row('hidden'),robots:'noindex,follow'},row('redirected'),row('app/private'),row('override')],[row('post')],{redirects:[{from:'/redirected'}],pages:{'/override':{robots:'noindex,follow'},'/blog/post':{robots:'noindex,follow'}}})
  for(const path of ['hidden','redirected','app/private','override','blog/post'])expect(result).not.toContain('vimbre.com/'+path)
 })
})
