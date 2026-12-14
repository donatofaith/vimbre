import {describe,expect,it} from 'vitest'
import {publicSitemapPathIsIndexable,publicTemplatePaths,sitemapXml} from '../server/public-sitemap.mjs'

describe('public sitemap coverage',()=>{
 it('includes requested public pages, templates and all seven known blog guides with lastmod',()=>{
  const required=['/','/blog','/privacy','/terms','/about','/careers','/how-it-works','/pricing','/faq','/integrations','/use-cases/handover','/use-cases/decisions','/use-cases/workday-planner','/for-individuals','/for-founders','/for-companies',...publicTemplatePaths]
  const posts=[
   {slug:'employee-handover-template',published:'2026-10-30',modified:'2026-11-17'},
   {slug:'how-to-write-a-handover-document',published:'2026-10-30',modified:'2026-12-03'},
   {slug:'handover-checklist-for-managers',published:'2026-10-30',modified:'2026-11-17'},
   {slug:'what-to-do-when-an-employee-leaves-suddenly',published:'2026-10-30',modified:'2026-11-18'},
   {slug:'annual-leave-handover-notes',published:'2026-10-30',modified:'2026-12-03'},
   {slug:'knowledge-loss-when-staff-leave',published:'2026-10-30',modified:'2026-11-17'},
   {slug:'vimbre-vs-fathom-which-one-actually-fits-how-you-work',published:'2026-11-18',modified:'2026-11-24'},
  ]
  const xml=sitemapXml(required,posts)
  for(const path of [...required,...posts.map(post=>'/blog/'+post.slug)]){
   expect(xml).toMatch(new RegExp('<url><loc>https://vimbre\\.com'+path.replaceAll('/','\\/')+'<\\/loc><lastmod>\\d{4}-\\d{2}-\\d{2}<\\/lastmod><\\/url>'))
  }
 })
 it('includes requested legal and Careers URLs despite old exclusions, but keeps unrelated exclusions and page safeguards',()=>{
  const matches=(path:string,pattern:string)=>path===pattern
  const configuration={sitemapExcludes:['/careers','/privacy','/terms','/competition-terms']}
  for(const path of ['/careers','/privacy','/terms'])expect(publicSitemapPathIsIndexable(path,configuration,matches)).toBe(true)
  expect(publicSitemapPathIsIndexable('/competition-terms',configuration,matches)).toBe(false)
  expect(publicSitemapPathIsIndexable('/careers',{pages:{'/careers':{robots:'noindex, follow'}}},matches)).toBe(false)
  expect(publicSitemapPathIsIndexable('/careers',{redirects:[{from:'/careers',to:'/jobs'}]},matches)).toBe(false)
 })
})
