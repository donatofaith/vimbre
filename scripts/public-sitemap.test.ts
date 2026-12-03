import {describe,expect,it} from 'vitest'
import {publicTemplatePaths,sitemapXml} from '../server/public-sitemap.mjs'

describe('public sitemap coverage',()=>{
 it('includes product, use-case, audience, template and blog URLs',()=>{
  const required=['/how-it-works','/pricing','/integrations','/use-cases/handover','/use-cases/decisions','/use-cases/workday-planner','/for-individuals','/for-founders','/for-companies',...publicTemplatePaths]
  const xml=sitemapXml(required,[{slug:'published-guide',published:'2026-12-03'}])
  for(const path of [...required,'/blog/published-guide'])expect(xml).toContain('<loc>https://vimbre.com'+path+'</loc>')
 })
})
