export const RICH_PREFIX='@vimbre-rich-v1:'
export const blogRichTags=new Set(['p','div','strong','em','u','a','br','table','tbody','thead','tr','td','th','ul','ol','li','blockquote','h3','h4','span'])
export function blogRichDocument(input){
 if(typeof input!=='string'||!input.startsWith(RICH_PREFIX)||input.length>10000)return null
 try{const doc=JSON.parse(input.slice(RICH_PREFIX.length));return doc&&Array.isArray(doc.blocks)?doc:null}catch{return null}
}
export function blogRichLink(value){try{const url=new URL(String(value??''));return url.protocol==='https:'&&!url.username&&!url.password?url.href:null}catch{return null}}
export const blogRichEscape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
function nodeHtml(node,depth=0){
 if(depth>18||!node||typeof node!=='object')return ''
 const type=String(node.type??'').toLowerCase()
 if(type==='text')return blogRichEscape(node.text)
 if(type==='br')return '<br>'
 const children=Array.isArray(node.children)?node.children.slice(0,1000).map(child=>nodeHtml(child,depth+1)).join(''):''
 if(!blogRichTags.has(type))return children
 if(type==='a'){const href=blogRichLink(node.href);return href?'<a href="'+blogRichEscape(href)+'" rel="noopener noreferrer">'+children+'</a>':children}
 if(type==='span'){const size=Number(node.size);return Number.isInteger(size)&&size>=12&&size<=32?'<span style="font-size:'+size+'px">'+children+'</span>':children}
 return '<'+type+'>'+children+'</'+type+'>'
}
export function blogRichHtml(value){const d=blogRichDocument(value);return d?d.blocks.slice(0,1000).map(node=>nodeHtml(node)).join(''):null}
