// Use the same validated text for visible content and FAQ structured data.
export function cmsFaq(value) {
 if (!Array.isArray(value)) return []
 const seen=new Set()
 return value.slice(0,30).flatMap(item=>{
  if(!item||typeof item.question!=='string'||typeof item.answer!=='string')return []
  const question=item.question.trim(),answer=item.answer.trim(),key=question.toLowerCase()
  if(!question||question.length>200||!answer||answer.length>2000||seen.has(key))return []
  seen.add(key)
  return [{question,answer}]
 })
}
