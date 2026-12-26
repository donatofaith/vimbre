import {it,expect}from 'vitest'
// @ts-expect-error The public HTML renderer is also used by the Node function.
import {blogContent}from '../server/website-blog.mjs'
const post={slug:'test-post',title:'A <script>title</script>',description:'Test description',author:'Vimbre',published:'2026-11-04',sections:[{heading:'Heading',paragraphs:['Safe <img src=x onerror=alert(1)> text']}],template:'<script>alert(1)</script>'}
it('escapes article, template and list content',()=>{const html=blogContent([post],'test-post');expect(html).not.toContain('<script>');expect(html).not.toContain('<img src=x');expect(html).toContain('&lt;script&gt;');expect(blogContent([post],'')).toContain('/blog/test-post')})
it('unknown or unpublished article addresses never render another article',()=>{const html=blogContent([post],'hidden-post');expect(html).toContain('Article not found');expect(html).not.toContain(post.description)})
it('shows ten articles per page with numbered navigation',()=>{const posts=Array.from({length:11},(_,i)=>({...post,slug:'post-'+i,title:'Post '+i,published:'2026-11-'+String(i+1).padStart(2,'0')}));const first=blogContent(posts,'',1),second=blogContent(posts,'',2);expect((first.match(/<article/g)??[])).toHaveLength(10);expect(first).toContain('href="/blog?page=2"');expect(first).not.toContain('Post 0');expect((second.match(/<article/g)??[])).toHaveLength(1);expect(second).toContain('Post 0');expect(second).toContain('aria-current="page">2</a>')})

it('renders approved inline marks while preserving old plain paragraphs',()=>{
  const formatted={...post,sections:[{heading:'Heading',paragraphs:['Plain paragraph','**Bold** *italic* ++underlined++ [guide](https://example.com/guide)']}]} 
  const html=blogContent([formatted],'test-post')
  expect(html).toContain('<p>Plain paragraph</p>')
  expect(html).toContain('<strong>Bold</strong>')
  expect(html).toContain('<em>italic</em>')
  expect(html).toContain('<u>underlined</u>')
  expect(html).toContain('<a href="https://example.com/guide"')
})
it('escapes markup-like text and refuses credential-bearing links',()=>{
  const formatted={...post,sections:[{heading:'Heading',paragraphs:['[unsafe](https://user:secret@example.com/) <script>']}]} 
  const html=blogContent([formatted],'test-post')
  expect(html).not.toContain('<a href="https://user')
  expect(html).not.toContain('<script>')
  expect(html).toContain('&lt;script&gt;')
})
