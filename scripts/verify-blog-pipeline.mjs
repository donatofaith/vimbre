import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {blogContent} from '../server/website-blog.mjs'
import {blogRichHtml} from '../src/lib/blog-rich.mjs'
import {blogStructuredDataScript} from '../src/lib/public-structured-data.mjs'
import handler from '../api/blog.mjs'

const rich = '@vimbre-rich-v1:'+JSON.stringify({blocks:[
  {type:'p',children:[{type:'text',text:'An agreed '},{type:'strong',children:[{type:'text',text:'decision'}]},{type:'text',text:' needs '},{type:'em',children:[{type:'text',text:'context'}]},{type:'u',children:[{type:'text',text:' that remains'}]}]},
  {type:'p',children:[{type:'a',href:'https://example.org/context',children:[{type:'text',text:'Read the source'}]}]},
  {type:'table',children:[{type:'tbody',children:[{type:'tr',children:[{type:'th',children:[{type:'text',text:'Task'}]},{type:'th',children:[{type:'text',text:'Owner'}]}]},{type:'tr',children:[{type:'td',children:[{type:'text',text:'Review'}]},{type:'td',children:[{type:'text',text:'Team'}]}]}]}]}
]})
const empty='@vimbre-rich-v1:{"blocks":[]}'
const image={url:'https://example.org/image.webp',alt:'Schedule overview'}
const post={slug:'cms-test-article',title:'CMS test article',description:'A publication pipeline fixture.',published:'2026-11-19',author:'Vimbre',sections:[
  {heading:'Formatted text and tables',paragraphs:[rich]},
  {heading:'Image without paragraph',paragraphs:[empty],image},
]}
const html=blogContent([post],'cms-test-article')
for(const expected of ['<strong>decision</strong>','<em>context</em>','<u> that remains</u>','<a href="https://example.org/context"','<table>','<th>Task</th>','<td>Team</td>','alt="Schedule overview"']){
  assert.ok(html.includes(expected),'Missing published formatting '+expected)
}
assert.ok(!html.includes('@vimbre-rich-v1:'),'Rich format should not leak into article body')
assert.ok(!html.includes('<p></p>'),'Image-only sections must not create blank paragraphs')
assert.match(blogContent([post],null),/href="\/blog\/cms-test-article"/,'Published articles must link from the blog index')
assert.match(blogContent([],null),/No articles published yet/,'Empty blog state must remain readable')
const unsafe='@vimbre-rich-v1:'+JSON.stringify({blocks:[{type:'a',href:'javascript:alert(1)',children:[{type:'text',text:'Blocked'}]},{type:'p',children:[{type:'text',text:'<script>alert(1)</script>'}]}]})
assert.ok(!(blogRichHtml(unsafe)??'').includes('href="javascript:'),'Unsafe URLs must not be emitted')
assert.ok((blogRichHtml(unsafe)??'').includes('&lt;script&gt;'),'Embedded script-like text must be escaped')
const shell=readFileSync(new URL('../api/generated/blog-shell.html',import.meta.url),'utf8')
const homepage=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
assert.match(homepage,/href="\/blog"/,'Homepage must link to the blog')
assert.match(shell,/href="\/blog"/,'Public blog shell must contain a Blog navigation link')
assert.match(shell,/<!--VIMBRE_BLOG_CONTENT-->/,'Dynamic article placeholder must survive prerender')
let payload='',status=200,headers={}
await handler({method:'GET',url:'/api/blog?format=capabilities'}, {
 setHeader(key,value){headers[key.toLowerCase()]=value},
 end(value=''){payload=String(value);return undefined},
 set statusCode(value){status=value},get statusCode(){return status}
})
assert.equal(status,200,'Blog capability endpoint must return 200')
assert.equal(JSON.parse(payload).rich_text_version,1,'Console must detect the matching rich-text renderer')
assert.equal(headers['access-control-allow-origin'],'*','Capability checks must work across console and website domains')

// Blog schema has one designated head script even when FAQ data is present.
const withFaq={...post,faq:[{question:'Where does context go?',answer:'Into the shared record.'}]}
const oneGraph=blogStructuredDataScript(withFaq)
assert.equal((oneGraph.match(/id="vimbre-blog-schema"/g)??[]).length,1)
assert.equal((oneGraph.match(/"@type":"FAQPage"/g)??[]).length,1)
assert.equal((oneGraph.match(/"@type":"BlogPosting"/g)??[]).length,1)
const headShell=(shell.match(/id="vimbre-blog-schema"/g)??[]).length
assert.equal(headShell,1,'Prerendered blog shell must include exactly one JSON-LD graph')
console.log('Blog publication pipeline checks passed (rendering, navigation, fixture, security, capabilities).')
