export const INDEXNOW_KEY = '7ed9c9e1c714103dae6d4127f4005ed7'
export const INDEXNOW_SITE = 'https://vimbre.com'

export async function indexNowUrlsFromSitemap(fetcher=fetch,modifiedSince=''){
  const response=await fetcher(INDEXNOW_SITE+'/sitemap.xml',{cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw new Error('sitemap_unavailable')
  const sitemap=await response.text()
  const urls=[...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(match=>{const loc=match[1].match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim()??'';const modified=match[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim().slice(0,10)??'';return {loc,modified}}).filter(entry=>!modifiedSince||Boolean(entry.modified&&entry.modified>=modifiedSince)).map(entry=>entry.loc).filter(value=>{
    try{const url=new URL(value);return url.origin===INDEXNOW_SITE&&!url.pathname.startsWith('/app/')}
    catch{return false}
  })
  const urlList=[...new Set(urls)]
  if(!urlList.length&&modifiedSince)return []
  if(!urlList.length||urlList.length>10000)throw new Error('invalid_sitemap')
  return urlList
}

export async function submitIndexNowSitemap(fetcher=fetch,modifiedSince=''){
  const urlList=await indexNowUrlsFromSitemap(fetcher,modifiedSince)
  if(!urlList.length)return {submitted:0,status:204}
  const response=await fetcher('https://api.indexnow.org/indexnow',{
    method:'POST',
    headers:{'Content-Type':'application/json; charset=utf-8'},
    body:JSON.stringify({host:'vimbre.com',key:INDEXNOW_KEY,keyLocation:INDEXNOW_SITE+'/'+INDEXNOW_KEY+'.txt',urlList}),
    signal:AbortSignal.timeout(15000),
  })
  if(response.status!==200&&response.status!==202){const error=new Error('indexnow_rejected');error.status=response.status;throw error}
  return {submitted:urlList.length,status:response.status}
}
