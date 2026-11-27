import {formatSeoTitle} from '../src/lib/seo-title.mjs'
import {effectiveSeoPage} from './editorial-seo.mjs'
import {matches,selected} from './marketing-snippets.mjs'

function decode(value){return String(value??'').replace(/&(?:amp|lt|gt|quot|#39);/g,entity=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"})[entity])}
function titleFrom(html){return decode(html.match(/<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/i)?.[1]??'').trim()}
function attributes(tag){
 const result={}
 for(const m of tag.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))result[m[1].toLowerCase()]=decode(m[2]??m[3]??'')
 return result
}
function headValue(html,tag,key,value,attribute='content'){
 const head=html.split(/<\/head>/i)[0]??''
 const tags=head.match(new RegExp('<'+tag+'\\b[^>]*>','gi'))??[]
 for(const item of tags){const a=attributes(item);if(a[key]===value)return a[attribute]??''}
 return ''
}
function row(label,expected,actual,status){return {label,expected:String(expected),actual:String(actual),passed:status,verified_at:new Date().toISOString()}}
async function request(path,fetcher){
 const response=await fetcher('https://vimbre.com'+path,{redirect:'manual',cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(9000)})
 const body=await response.text()
 return {status:response.status,body,location:response.headers?.get('location')??'',contentType:response.headers?.get('content-type')??''}
}
export async function verifyMarketingSection({section,path='/',configuration={},fallbackLlms='',fetcher=fetch}){
 const checks=[]
 const add=(name,expected,actual,pass)=>checks.push(row(name,expected,actual,pass))
 const safePath=/^\/[a-z0-9_/-]*$/i.test(path)&&!/^\/(?:app|api|auth|login|signup|join|forgot|reset-password)(?:\/|$)/i.test(path)
 if(!['Tracking','SEO','Verification','Crawlers','Redirects'].includes(section)||!safePath)throw Error('Choose a supported public page and section.')
 if(section==='Crawlers'){
   const [robots,llms,sitemap]=await Promise.all([
     request('/robots.txt',fetcher),request('/llms.txt',fetcher),request('/sitemap.xml',fetcher)])
   add('robots.txt response',200,robots.status,robots.status===200)
   if(configuration.robots) add('Published robots.txt',configuration.robots.trim(),robots.body.trim(),robots.body.trim()===configuration.robots.trim())
   add('llms.txt response',200,llms.status,llms.status===200)
   const expected=configuration.llms?.trim()||fallbackLlms.trim()
   if(expected)add('Published llms.txt',expected,llms.body.trim(),llms.body.trim()===expected)
   add('Sitemap response',200,sitemap.status,sitemap.status===200)
   for(const excluded of (configuration.sitemapExcludes??[]).slice(0,25)){
     if(typeof excluded!=='string'||excluded.includes('*'))continue
     const found=sitemap.body.includes('<loc>https://vimbre.com'+excluded+'</loc>')
     add('Sitemap exclusion: '+excluded,'Absent',found?'Present':'Absent',!found)
   }
 }else if(section==='Redirects'){
   const entries=(configuration.redirects??[]).slice(0,12)
   for(const item of entries){
     if(!/^\/[a-z0-9_/-]*$/i.test(item.from))continue
     const result=await request(item.from,fetcher)
     const location=decode(result.location)
     add('Redirect '+item.from,item.status+' → '+item.to,result.status+' → '+location,result.status===item.status&&(location===item.to||location==='https://vimbre.com'+item.to||location.startsWith(item.to+'?')))
   }
 }else{
   const html=await request(path,fetcher)
   add('Page response '+path,200,html.status,html.status===200)
   if(section==='Tracking'){
     const snippets=(configuration.snippets??[]).filter(s=>selected(s,path))
     for(const item of snippets.slice(0,25))add('Snippet '+item.name,'Present',html.body.includes('<!--vimbre-snippet:'+item.id+'-->')?'Present':'Missing',html.body.includes('<!--vimbre-snippet:'+item.id+'-->'))
   } else if(section==='Verification'){
     for(const v of (configuration.verification??[]).slice(0,25)){
       const actual=headValue(html.body,'meta','name',v.name)
       add('Verification '+v.name,v.content,actual,actual===v.content)
     }
   } else {
     const defaults=configuration.defaults??{},page=effectiveSeoPage(path,configuration)??{}
     if(page.title){
       const expected=formatSeoTitle(page.title,defaults.titleTemplate)
       const actual=titleFrom(html.body);add('Page title',expected,actual,actual===expected)
     }
     if(page.description||defaults.description){
       const expected=page.description||defaults.description
       const actual=headValue(html.body,'meta','name','description')
       add('Meta description',expected,actual,actual===expected)
     }
     if(page.canonical){
       const actual=headValue(html.body,'link','rel','canonical','href')
       add('Canonical URL',page.canonical,actual,actual===page.canonical)
     }
     if(page.robots){
       const actual=headValue(html.body,'meta','name','robots')
       add('Robots meta',page.robots,actual,actual===page.robots)
     }
     if(page.ogTitle){
       const actual=headValue(html.body,'meta','property','og:title')
       add('Social title',formatSeoTitle(page.ogTitle),actual,actual===formatSeoTitle(page.ogTitle))
     }
     if(page.ogDescription){
       const actual=headValue(html.body,'meta','property','og:description')
       add('Social description',page.ogDescription,actual,actual===page.ogDescription)
     }
     if(page.ogImage||defaults.socialImage){
       const expected=page.ogImage||defaults.socialImage
       const actual=headValue(html.body,'meta','property','og:image')
       add('Social image',expected,actual,actual===expected)
     }
   }
 }
 return {section,path,passed:checks.filter(c=>c.passed).length,total:checks.length,checks,
         note:'Results compare published settings with public responses. Draft changes are not included until their section is published.'}
}
