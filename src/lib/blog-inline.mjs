const MARKUP=/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\+\+([^+\n]+)\+\+/g

export function blogInline(value) {
  const input=String(value??'')
  const parts=[]
  let cursor=0
  for (const match of input.matchAll(MARKUP)) {
    const start=match.index
    if(start>cursor) parts.push({kind:'text',text:input.slice(cursor,start)})
    if(match[1]&&match[2]) {
      try {
        const url=new URL(match[2])
        if(url.protocol==='https:'&&!url.username&&!url.password) parts.push({kind:'link',text:match[1],href:url.href})
        else parts.push({kind:'text',text:match[0]})
      } catch {parts.push({kind:'text',text:match[0]})}
    } else if(match[3]) parts.push({kind:'bold',text:match[3]})
    else if(match[4]) parts.push({kind:'italic',text:match[4]})
    else if(match[5]) parts.push({kind:'underline',text:match[5]})
    cursor=start+match[0].length
  }
  if(cursor<input.length) parts.push({kind:'text',text:input.slice(cursor)})
  return parts
}
