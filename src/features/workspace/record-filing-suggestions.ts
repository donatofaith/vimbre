export type FilingCandidate={kind:'task'|'decision';id:string;title:string}
export type FilingSuggestion={name:string;reason:string;items:FilingCandidate[]}
/** Validate model output against current visible unfiled items. No model-selected IDs or permissions are trusted. */
export function parseFilingSuggestions(output:string,visible:readonly FilingCandidate[]):FilingSuggestion[]{
 let parsed:unknown
 try{parsed=JSON.parse(output.replace(/^\s*```(?:json)?\s*|\s*```\s*$/gi,''))}catch{return []}
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||!Array.isArray((parsed as {groups?:unknown}).groups))return []
 const allowed=new Map(visible.map(item=>[item.kind+':'+item.id,item]))
 const taken=new Set<string>(),names=new Set<string>(),result:FilingSuggestion[]=[]
 for(const candidate of (parsed as {groups:unknown[]}).groups.slice(0,4)){
  if(!candidate||typeof candidate!=='object'||Array.isArray(candidate))continue
  const row=candidate as {name?:unknown;reason?:unknown;items?:unknown}
  const name=typeof row.name==='string'?row.name.trim().slice(0,100):''
  const reason=typeof row.reason==='string'?row.reason.trim().slice(0,260):''
  if(name.length<4||!reason||names.has(name.toLowerCase())||!Array.isArray(row.items))continue
  const items:FilingCandidate[]=[],inGroup=new Set<string>()
  for(const id of row.items.slice(0,25)){
   if(typeof id!=='string'||taken.has(id)||inGroup.has(id))continue
   const found=allowed.get(id)
   if(!found)continue
   items.push(found);inGroup.add(id)
  }
  if(items.length<2)continue
  for(const item of items)taken.add(item.kind+':'+item.id)
  names.add(name.toLowerCase())
  result.push({name,reason,items})
 }
 return result
}
