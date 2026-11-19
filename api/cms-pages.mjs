import {publishedCmsPages,cmsNavigation} from '../server/website-pages.mjs'
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8')
 if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;return res.end()}
 try{
  const url=new URL(req.url,'https://vimbre.com')
  const slug=url.searchParams.get('slug')||''
  if(slug&&!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)){res.statusCode=404;return res.end('{}')}
  const pages=slug?await publishedCmsPages(slug):await publishedCmsPages()
  if(!pages){res.statusCode=404;return res.end('{}')}
  const data=slug?{page:pages}:{navigation:{header:cmsNavigation(pages,'header'),footer:cmsNavigation(pages,'footer')}}
  return res.end(req.method==='HEAD'?'':JSON.stringify(data))
 }catch{res.statusCode=503;return res.end(JSON.stringify({error:'CMS unavailable'}))}
}
