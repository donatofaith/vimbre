import {describe,expect,it} from 'vitest'
import {readFileSync} from 'node:fs'
import {homeSections} from './public-navigation'
const source=(file:string)=>readFileSync(new URL(file,import.meta.url),'utf8')
describe('public website link targets',()=>{
 it('takes Product to the interactive demo, not the problem section',()=>{
  expect(homeSections.product).toBe('/#product-demo')
  expect(source('./SampleConversation.tsx')).toContain('id="product-demo"')
 })
 it('takes How it works to the named homepage steps',()=>{
  expect(homeSections.howItWorks).toBe('/#how-it-works')
  expect(source('./HowItWorks.tsx')).toContain('id="how-it-works"')
 })
 it('takes Pricing and Integrations to their intended destinations',()=>{
  expect(homeSections.pricing).toBe('/#pricing')
  expect(source('./LandingPage.tsx')).toContain('id="pricing"')
  expect(homeSections.integrations).toBe('/integrations')
 })
 it('reuses the same destinations in the blog footer and main footer',()=>{
  for(const file of ['./BlogPage.tsx','./PublicFrame.tsx']){
   const text=source(file)
   expect(text).toContain('homeSections.product')
   expect(text).toContain('homeSections.howItWorks')
   expect(text).toContain('homeSections.pricing')
   expect(text).toContain('homeSections.integrations')
  }
 })
 it('keeps the article spacing scoped separately from the blog index',()=>{
  expect(source('./BlogPage.tsx')).toContain('rs-blog-article-main')
  expect(source('./landing.css')).toContain('rs-blog-article-main')
  expect(source('./landing.css')).toContain('.rf-blog-index')
 })
})
