// Append a fresh public index; preserve the independently published editorial base.
const origin='https://vimbre.com'
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/
const start='<!-- vimbre:published-content:start -->'
const end='<!-- vimbre:published-content:end -->'
const factsStart='<!-- vimbre:verified-facts:start -->'
const factsEnd='<!-- vimbre:verified-facts:end -->'
const clean=value=>String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/[\\[\]<>]/g,'').replace(/\s+/g,' ').trim()
const indexable=robots=>!/(?:^|[\s,])noindex(?:$|[\s,])/i.test(String(robots??''))
export function publishedLlms(base,pages,posts,release={}){
 let editorial=String(base??'')
 const factsFirst=editorial.indexOf(factsStart),factsLast=editorial.indexOf(factsEnd,Math.max(factsFirst,0))
 if(factsFirst>=0&&factsLast>=factsFirst)editorial=editorial.slice(0,factsFirst)+editorial.slice(factsLast+factsEnd.length)
 // Gmail and Google Drive are still in progress and must not be presented as available integrations.
 editorial=editorial.split('\n').filter(line=>!/(?:gmail|google drive)/i.test(line)).join('\n')
 const first=editorial.indexOf(start),last=editorial.indexOf(end,Math.max(first,0))
 if(first>=0&&last>=first)editorial=editorial.slice(0,first)+editorial.slice(last+end.length)
 editorial=editorial.trimEnd()
 const verifiedFacts=[
  factsStart,
  '## Plans and trial',
  '',
  '- Free: £0 per workspace per month, for up to 3 people.',
  '- Starter: £29 per month or £348 billed yearly, for up to 10 people.',
  '- Growth: £99 per month or £1,188 billed yearly, for up to 50 people.',
  '- Business: £249 per month or £2,988 billed yearly, for up to 250 people.',
  '- Enterprise: custom pricing for teams with more than 250 people.',
  '- Starter, Growth and Business include a 14-day free trial. No card is required to start.',
  '',
  '## Connections',
  '',
  '- [Integrations](https://vimbre.com/integrations): See the tools currently supported by Vimbre.',
  '- MCP connector: Add a custom MCP server URL, choose a resource and review it in Capture.',
  '',
  '## Templates',
  '',
  '- [Annual leave handover template](https://vimbre.com/annual-leave-handover-template)',
  '- [Handover form template](https://vimbre.com/handover-form-template)',
  '- [Meeting minutes template](https://vimbre.com/meeting-minutes-template)',
  '- [Project handover template](https://vimbre.com/project-handover-template)',
  '- [Work handover template](https://vimbre.com/work-handover-template)',
  factsEnd,
 ].join('\n')
 editorial+=(editorial?'\n\n':'')+verifiedFacts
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
