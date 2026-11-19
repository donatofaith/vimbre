import {describe,expect,it} from 'vitest'
import {cmsContent,cmsHtml,cmsNavigation,cmsPath} from '../server/website-pages.mjs'
const page={slug:'client-stories',title:'Client stories',description:'How businesses keep decisions and reasons together.',sections:[{heading:'A useful decision',paragraphs:['@vimbre-rich-v1:'+JSON.stringify({blocks:[{type:'p',children:[{type:'strong',children:[{type:'text',text:'Keep context'}]}]}]})]}],showHeader:true,showFooter:false,includeInSitemap:true}
describe('published page renderer',()=>{
 it('escapes unsafe title and renders structured rich content',()=>{
  const output=cmsContent({...page,title:'<script>alert(1)</script>'})
  expect(output).not.toContain('<script>')
  expect(output).toContain('&lt;script&gt;')
  expect(output).toContain('<strong>Keep context</strong>')
 })
 it('limits navigation to selected placement',()=>{
  expect(cmsNavigation([page],'header')).toEqual([{path:'/client-stories',label:'Client stories'}])
  expect(cmsNavigation([page],'footer')).toEqual([])
 })
 it('renders page SEO and sitemap independent metadata',()=>{
  const shell='<html><head><title>Default</title><link rel="canonical" href="https://vimbre.com/"></head><body><!--VIMBRE_CMS_HEADER--><!--VIMBRE_CMS_CONTENT--><!--VIMBRE_CMS_FOOTER--></body></html>'
  const result=cmsHtml(shell,page,{header:cmsNavigation([page],'header'),footer:[]})
  expect(result).toContain('<title>Client stories | Vimbre</title>')
  expect(result).toContain('content="index,follow"')
  expect(result).toContain('href="/client-stories"')
  expect(cmsPath('/client-stories')).toBe(true)
  expect(cmsPath('/app/chat')).toBe(false)
 })
})
