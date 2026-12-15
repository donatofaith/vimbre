import {describe,expect,it} from 'vitest'
import {blogRichDocument,blogRichHtml,blogRichLink} from '../src/lib/blog-rich.mjs'
import {richParagraphHtml} from '../server/website-blog.mjs'
describe('rich blog content on the public site',()=>{
 it('renders structured bold, italic, underline and tables',()=>{
  const rich='@vimbre-rich-v1:'+JSON.stringify({blocks:[{type:'p',children:[{type:'strong',children:[{type:'text',text:'Bold'}]},{type:'em',children:[{type:'text',text:'Italic'}]},{type:'u',children:[{type:'text',text:'Underline'}]}]},{type:'table',children:[{type:'tbody',children:[{type:'tr',children:[{type:'td',children:[{type:'text',text:'Cell'}]}]}]}]}]})
  const html=richParagraphHtml(rich);expect(html).toContain('<strong>Bold</strong>');expect(html).toContain('<em>Italic</em>');expect(html).toContain('<u>Underline</u>');expect(html).toContain('<table>');expect(html).not.toContain('@vimbre-rich-v1:')
 })
 it('preserves existing Markdown-marked paragraphs',()=>expect(richParagraphHtml('**Legacy bold**')).toContain('<strong>Legacy bold</strong>'))
 it('renders bounded font sizes in rich paragraphs',()=>{const value='@vimbre-rich-v1:'+JSON.stringify({blocks:[{type:'p',children:[{type:'span',size:22,children:[{type:'text',text:'Larger text'}]}]}]});expect(richParagraphHtml(value)).toContain('<span style="font-size:22px">Larger text</span>');const unsafe='@vimbre-rich-v1:'+JSON.stringify({blocks:[{type:'span',size:99,children:[{type:'text',text:'Text'}]}]});expect(richParagraphHtml(unsafe)).not.toContain('font-size:99px')})
 it('strips unsafe elements and links',()=>{
  const value='@vimbre-rich-v1:'+JSON.stringify({blocks:[{type:'a',href:'javascript:alert(1)',children:[{type:'text',text:'Link'}]},{type:'p',children:[{type:'text',text:'<script>alert(1)</script>'}]}]})
  const html=blogRichHtml(value)??'';expect(html).not.toContain('<script>');expect(html).not.toContain('href="javascript:');expect(html).toContain('&lt;script&gt;')
 })
 it('supports empty image-only section content',()=>{
  const value='@vimbre-rich-v1:{"blocks":[]}';expect(blogRichDocument(value)?.blocks).toEqual([]);expect(richParagraphHtml(value)).not.toContain('<p>');expect(blogRichLink('https://user:secret@example.com')).toBeNull()
 })
})
