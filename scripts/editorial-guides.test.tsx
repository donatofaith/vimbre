import {expect,it} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {StaticRouter} from 'react-router-dom'
import {PublicPageContent,editorialGuides} from '../src/features/public/PublicPage'
import {publicPages} from '../src/features/public/public-content'

it('renders every expanded guide with substantial unique editorial copy and valid contextual links',()=>{
 const permitted=new Set([...Object.keys(publicPages),'/privacy','/meeting-minutes-template','/project-handover-template','/work-handover-template','/annual-leave-handover-template','/blog/annual-leave-handover-notes','/blog/employee-handover-template','/blog/handover-checklist-for-managers','/blog/how-to-write-a-handover-document','/blog/knowledge-loss-when-staff-leave','/blog/what-to-do-when-an-employee-leaves-suddenly'])
 expect(Object.keys(editorialGuides)).toHaveLength(7)
 for(const [path,guide] of Object.entries(editorialGuides)){
  const html=renderToStaticMarkup(<StaticRouter location={path}><PublicPageContent path={path}/></StaticRouter>)
  const body=guide.sections.flatMap(([title,paragraphs])=>[title,...paragraphs]).join(' ')
  expect(body.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').trim().split(/\s+/).length).toBeGreaterThanOrEqual(1500)
  expect(html).toContain('data-editorial="'+guide.id+'"')
  if(!path.startsWith('/for-'))expect(html).toContain('public-page-opening public-page-opening--editorial')
  expect(html.match(/<h1\b/g)).toHaveLength(1)
  for(const [heading,paragraphs] of guide.sections){
   expect(html).toContain(heading.replace(/&/g,'&amp;').replace(/'/g,'&#x27;').replace(/"/g,'&quot;'))
   for(const paragraph of paragraphs){
    for(const match of paragraph.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)){
     const href=match[2]
     if(href.startsWith('/'))expect(permitted.has(href),path+': '+href).toBe(true)
     else expect(href.startsWith('https://')).toBe(true)
     expect(html).toContain('href="'+href.replace(/&/g,'&amp;')+'"')
    }
   }
  }
 }
})

it('renders the About product views as live Capture and Handover components',()=>{
 const html=renderToStaticMarkup(<StaticRouter location="/about"><PublicPageContent path="/about"/></StaticRouter>)
 expect(html).toContain('aria-label="Live Capture example"')
 expect(html).toContain('aria-label="Live Handover example"')
 expect(html).toContain('>Capture<')
 expect(html).toContain('>Handover<')
 expect(html.match(/<figure>/g)).toHaveLength(1)
 expect(html).not.toContain('home-capture.webp')
 expect(html).not.toContain('home-handover.webp')
})

