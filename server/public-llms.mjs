// Append a fresh public index; preserve the independently published editorial base.
const origin='https://vimbre.com'
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/
const start='<!-- vimbre:published-content:start -->'
const end='<!-- vimbre:published-content:end -->'
const clean=value=>String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/[\\[\]<>]/g,'').replace(/\s+/g,' ').trim()
const indexable=robots=>!/(?:^|[\s,])noindex(?:$|[\s,])/i.test(String(robots??''))
export function publishedLlms(base,pages,posts,release={}){
 let editorial=String(base??'')
 const first=editorial.indexOf(start),last=editorial.indexOf(end,Math.max(first,0))
 if(first>=0&&last>=first)editorial=editorial.slice(0,first)+editorial.slice(last+end.length)
 editorial=editorial.trimEnd()
 const seen=new Set()
 const entries=(items,prefix)=>items.flatMap(item=>{
  if(!item||typeof item.slug!=='string'||!slugPattern.test(item.slug)||!indexable(item.robots))return []
  const path=prefix+item.slug,url=origin+path
  if(!indexable(release?.pages?.[path]?.robots)||release?.redirects?.some(r=>r.from===path)||seen.has(url))return []
  // Avoid duplicating exact canonical URLs already listed in the editorial text.
  if(editorial.includes('('+url+')'))return []
  const title=clean(item.title).slice(0,180),description=clean(item.description).slice(0,500)
  if(!title)return []
  seen.add(url)
  return ['- ['+title+']('+url+')'+(description?': '+description:'')]
 }).sort((a,b)=>a.localeCompare(b))
 const sections=[['Published pages',entries(pages,'/')],['Published blog posts',entries(posts,'/blog/')]].filter(([,list])=>list.length).map(([title,list])=>'## '+title+'\n\n'+list.join('\n'))
 return editorial+(sections.length?'\n\n'+start+'\n'+sections.join('\n\n')+'\n'+end:'')+'\n'
}
