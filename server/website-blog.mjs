import {relatedPosts} from '../src/lib/blog-related.mjs'
import {faqHtml} from '../src/lib/faq-html.mjs'
import { blogAuthor } from '../src/lib/blog-author.mjs'
import {blogImage} from '../src/lib/blog-image.mjs'
import {blogInline} from '../src/lib/blog-inline.mjs'
import {blogRichHtml,blogRichDocument} from '../src/lib/blog-rich.mjs'
export async function publishedPosts(){const url=process.env.SUPABASE_URL||process.env.VITE_SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.VITE_SUPABASE_PUBLISHABLE_KEY;if(!url||!key)throw Error('Blog unavailable');const r=await fetch(url+'/rest/v1/rpc/website_blog',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_slug:null}),signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Blog unavailable');const posts=await r.json();if(!Array.isArray(posts))throw Error('Blog unavailable');return posts}
export const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export function richHeadingHtml(value) {const doc=blogRichDocument(value);if(!doc)return escape(value);return doc.blocks.map(node=>{const html=blogRichHtml('@vimbre-rich-v1:'+JSON.stringify({blocks:[{type:'p',children:node.children??[]}]}));return html&&html.startsWith('<p>')?html.slice(3,-4):html??''}).join('')}
export function richParagraphHtml(value) {const rich=blogRichHtml(value);return rich===null?'<p>'+inlineHtml(value)+'</p>':'<div class="blog-rich-content">'+rich+'</div>'}
export function inlineHtml(value) {
  return blogInline(value).map(part=>{
    const text=escape(part.text)
    if(part.kind==='bold')return '<strong>'+text+'</strong>'
    if(part.kind==='italic')return '<em>'+text+'</em>'
    if(part.kind==='underline')return '<u>'+text+'</u>'
    if(part.kind==='link')return '<a href="'+escape(part.href)+'" rel="noopener noreferrer">'+text+'</a>'
    return text
  }).join('')
}
function imageHtml(value, featured = false) {
  const image = blogImage(value)
  if (!image) return ''
  return '<img class="blog-image' + (featured ? ' blog-image-featured' : '') + '" src="' + escape(image.url) +
    '" alt="' + escape(image.alt) + '" loading="' + (featured ? 'eager' : 'lazy') +
    '" decoding="async" referrerpolicy="no-referrer">'
}
/* Matches BlogPage.tsx */
const BLOG_PAGE_SIZE=10
export function blogContent(posts,slug,page=1){const p=slug?posts.find(p=>p.slug===slug):null;if(slug&&!p)return '<h1>Article not found</h1><a href="/blog">Back to Blog</a>';if(!p){
  const date=published=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(published+'T12:00:00Z'))
  const intro='<div class="rf-blog-intro"><h1>Blog</h1></div>'
  if(!posts.length)return intro+'<p class="rf-blog-empty">No articles published yet.</p>'
  const sorted=[...posts].sort((a,b)=>b.published.localeCompare(a.published)),totalPages=Math.max(1,Math.ceil(sorted.length/BLOG_PAGE_SIZE)),currentPage=Math.min(Math.max(Math.trunc(page)||1,1),totalPages),visible=sorted.slice((currentPage-1)*BLOG_PAGE_SIZE,currentPage*BLOG_PAGE_SIZE)
  const pageHref=number=>number===1?'/blog':'/blog?page='+number
  const pagination=totalPages>1?'<nav class="rf-blog-pagination" aria-label="Blog pages">'+(currentPage>1?'<a href="'+pageHref(currentPage-1)+'">Previous</a>':'')+Array.from({length:totalPages},(_,i)=>i+1).map(number=>'<a href="'+pageHref(number)+'"'+(number===currentPage?' aria-current="page"':'')+'>'+number+'</a>').join('')+(currentPage<totalPages?'<a href="'+pageHref(currentPage+1)+'">Next</a>':'')+'</nav>':''
  return intro+'<div class="rf-blog-list">'+visible.map((item,i)=>{
    const url='/blog/'+escape(item.slug),title=escape(item.title)
    const image=blogImage(item.featuredImage)
    return '<article'+(currentPage===1&&i===0&&image?' class="rf-blog-featured"':'')+'>'+(image?'<a class="rf-blog-image-link" href="'+url+'" aria-label="Read '+title+'">'+imageHtml(image)+'</a>':'')+'<div class="rf-blog-card-copy"><time datetime="'+escape(item.published)+'">'+escape(date(item.published))+'</time><h2><a href="'+url+'">'+title+'</a></h2><p>'+escape(item.description)+'</p><a class="rs-text-link" href="'+url+'">Read article <span aria-hidden="true">→</span></a></div></article>'
  }).join('')+'</div>'+pagination
};return '<article><a class="rs-text-link"href="/blog">← Blog</a><h1>'+escape(p.title)+'</h1><p class="rf-blog-meta">'+'<a href="'+escape(blogAuthor.url)+'" rel="author">'+escape(blogAuthor.name)+'</a> · <time datetime="'+escape(p.published)+'">'+escape(p.published)+'</time></p><p class="rf-blog-description">'+escape(p.description)+'</p>'+imageHtml(p.featuredImage,true)+p.sections.map(s=>'<section><h2>'+richHeadingHtml(s.headingRich??s.heading)+'</h2>'+s.paragraphs.map(richParagraphHtml).join('')+imageHtml(s.image)+'</section>').join('')+(p.template?'<section class="guide-template"><h2>Free, reusable template</h2><a class="rs-button"href="/api/blog?format=template&amp;slug='+escape(p.slug)+'"download>Download template (.txt)</a><pre>'+escape(p.template)+'</pre></section>':'')+(p.faq?.length?'<section><h2>Frequently asked questions</h2>'+faqHtml(p.faq,escape)+'</section>':'')+'<section class="blog-product-cta" aria-labelledby="blog-cta-heading"><h2 id="blog-cta-heading">Keep decisions and handovers in one place</h2><p>Use Vimbre to turn conversations into a shared record of decisions, next steps and who owns them.</p><a class="rs-button" href="/signup">Start free with Vimbre →</a></section><aside class="guide-related"><h2>Related articles</h2><ul>'+relatedPosts(posts,p).map(x=>'<li><a href="/blog/'+escape(x.slug)+'">'+escape(x.title)+'</a></li>').join('')+'</ul></aside></article>'}
