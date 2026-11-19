import {describe,it,expect} from 'vitest'
import {verifyMarketingSection} from '../server/marketing-live-check.mjs'
const reply=(text,status=200,location='')=>({
  status,text:async()=>text,headers:{get:name=>name==='location'?location:null}
})
const fetcher=async(url)=>{
  const path=new URL(url).pathname
  if(path==='/robots.txt')return reply('User-agent: *\nAllow: /')
  if(path==='/llms.txt')return reply('# Vimbre\n- [Blog](https://vimbre.com/blog)')
  if(path==='/sitemap.xml')return reply('<urlset><url><loc>https://vimbre.com/blog</loc></url></urlset>')
  if(path==='/go')return reply('',301,'/how-it-works')
  return reply('<head><title>Test | Vimbre</title><meta name="description" content="Helpful notes"><meta name="robots" content="index,follow"><link rel="canonical" href="https://vimbre.com/blog"><meta name="google-site-verification" content="ABC"></head><!--vimbre-snippet:tracking-->')
}
describe('marketing verification against published website output',()=>{
 it('checks llms, robots and sitemap independently',async()=>{
  const report=await verifyMarketingSection({section:'Crawlers',configuration:{robots:'User-agent: *\nAllow: /',llms:'# Vimbre\n- [Blog](https://vimbre.com/blog)',sitemapExcludes:['/excluded']},fetcher})
  expect(report.passed).toBe(report.total)
  expect(report.checks.some(x=>x.label==='Published llms.txt')).toBe(true)
 })
 it('detects stale content',async()=>{
  const report=await verifyMarketingSection({section:'Crawlers',configuration:{llms:'# Revised'},fetcher})
  expect(report.checks.find(x=>x.label==='Published llms.txt').passed).toBe(false)
 })
 it('checks SEO head against the published configuration',async()=>{
  const report=await verifyMarketingSection({section:'SEO',path:'/blog',configuration:{defaults:{titleTemplate:'{title} | Vimbre'},pages:{'/blog':{title:'Test',description:'Helpful notes',robots:'index,follow',canonical:'https://vimbre.com/blog'}}},fetcher})
  expect(report.passed).toBe(report.total)
 })
 it('finds verification tags and tracking markers',async()=>{
  const verify=await verifyMarketingSection({section:'Verification',configuration:{verification:[{name:'google-site-verification',content:'ABC'}]},fetcher})
  expect(verify.passed).toBe(verify.total)
  const track=await verifyMarketingSection({section:'Tracking',configuration:{snippets:[{id:'tracking',enabled:true,scope:'all'}]},fetcher})
  expect(track.passed).toBe(track.total)
 })
 it('verifies redirects without blindly following them',async()=>{
  const report=await verifyMarketingSection({section:'Redirects',configuration:{redirects:[{from:'/go',to:'/how-it-works',status:301}]},fetcher})
  expect(report.passed).toBe(report.total)
 })
})
