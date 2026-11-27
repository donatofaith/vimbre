import {describe,it,expect} from 'vitest'
import {renderSeoHead} from '../server/marketing-seo.mjs'
import {legacyEditorialSeo,effectiveSeoPage} from '../server/editorial-seo.mjs'
import {formatSeoTitle} from '../src/lib/seo-title.mjs'
import {publicPages} from '../src/features/public/public-content'
const shell='<html><head><title>Blog | Vimbre</title><meta property="og:title" content="Blog | Vimbre"><meta name="twitter:title" content="Blog | Vimbre"></head><body></body></html>'
describe('public SEO title consistency',()=>{
 it('applies a default suffix exactly once, including existing HTML and escaped entities',()=>{
  const cfg={defaults:{titleTemplate:'{title} | Vimbre'}}
  const html=renderSeoHead(shell,'/blog',cfg)
  expect(html).toContain('<title>Blog | Vimbre</title>')
  expect(html).not.toContain('Vimbre | Vimbre')
  expect(renderSeoHead(shell.replace('<title>Blog | Vimbre','<title>Research &amp; development | Vimbre'),'/blog',cfg)).toContain('<title>Research &amp; development | Vimbre</title>')
  expect(formatSeoTitle('Template | Vimbre | Vimbre','{title} | Vimbre')).toBe('Template | Vimbre')
 })
 it('aligns the seven legacy overrides with the actual page metadata, including social titles',()=>{
  expect(Object.keys(legacyEditorialSeo)).toHaveLength(7)
  for(const [path,legacy] of Object.entries(legacyEditorialSeo)){
   expect(legacy.title).toBe(publicPages[path].title)
   expect(legacy.description).toBe(publicPages[path].description)
   const cfg={defaults:{titleTemplate:'{title} | Vimbre'},pages:{[path]:{title:legacy.oldTitle,description:legacy.oldDescription,robots:'index,follow'}}}
   const html=renderSeoHead(shell,path,cfg)
   expect(html).toContain('<title>'+legacy.title.replaceAll('&','&amp;')+'</title>')
   expect(html).toContain('property="og:title" content="'+legacy.title.replaceAll('&','&amp;')+'"')
   expect(html).toContain('name="twitter:title" content="'+legacy.title.replaceAll('&','&amp;')+'"')
   expect(effectiveSeoPage(path,cfg).description).toBe(legacy.description)
   expect(effectiveSeoPage(path,cfg).robots).toBe('index,follow')
  }
 })
 it('preserves new Console overrides and deliberate social titles',()=>{
  const path='/for-individuals'
  const config={defaults:{titleTemplate:'{title} | Vimbre'},pages:{[path]:{title:'New approved title',description:'New description',ogTitle:'Custom share title'}}}
  const html=renderSeoHead(shell,path,config)
  expect(html).toContain('<title>New approved title | Vimbre</title>')
  expect(html).toContain('content="Custom share title"')
  expect(html).toContain('content="New description"')
 })
})
