import { articleData, blogIndexData, serializeStructuredData } from '../../lib/public-structured-data.mjs'
import { blogAuthor } from '../../lib/blog-author.mjs'
import {blogImage} from '../../lib/blog-image.mjs'
import {blogInline} from '../../lib/blog-inline.mjs'
import {blogRichDocument,blogRichLink,blogRichTags} from '../../lib/blog-rich.mjs'
import type {BlogRichNode} from '../../lib/blog-rich.mjs'
import {CookieSettingsLink} from '../analytics/AnalyticsConsent'
import { createElement,useEffect,useState } from 'react'
import type {ReactNode} from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { LandingHeader } from './LandingHeader'
import { blogPosts } from './blog-content'
import { homeSections } from './public-navigation'
import type {BlogPost}from './blog-content'
declare global{interface Window{__VIMBRE_BLOG__?:BlogPost[]}}
import './landing.css'
const BLOG_PAGE_SIZE=6
function ArticleImage({value,featured=false}:{value:unknown;featured?:boolean}) {
  const image=blogImage(value)
  return image ? <img className={featured?'blog-image blog-image-featured':'blog-image'} src={image.url} alt={image.alt} loading={featured?'eager':'lazy'} decoding="async" referrerPolicy="no-referrer"/> : null
}
function RichNode({value}:{value:BlogRichNode}) {
  const render=(node:BlogRichNode,key:string,depth=0):ReactNode=>{
    if(depth>18)return null
    const tag=String(node?.type??'').toLowerCase()
    if(tag==='text')return String(node.text??'')
    if(tag==='br')return createElement('br',{key})
    const children=Array.isArray(node.children)?node.children.slice(0,1000).map((child,i)=>render(child,key+'-'+i,depth+1)):[]
    if(!blogRichTags.has(tag))return children
    if(tag==='a'){const href=blogRichLink(node.href);return href?createElement('a',{key,href,rel:'noopener noreferrer'},...children):children}
    return createElement(tag,{key},...children)
  }
  return <>{render(value,'root')}</>
}
function ArticleParagraph({value}:{value:string}) {
  const doc=blogRichDocument(value)
  if(doc)return <div className='blog-rich-content'>{doc.blocks.slice(0,1000).map((node,i)=><RichNode key={i} value={node}/>)}</div>
  return <p>{blogInline(value).map((part,i)=>{
    if(part.kind==='bold')return <strong key={i}>{part.text}</strong>
    if(part.kind==='italic')return <em key={i}>{part.text}</em>
    if(part.kind==='underline')return <u key={i}>{part.text}</u>
    if(part.kind==='link')return <a key={i} href={part.href} rel="noopener noreferrer">{part.text}</a>
    return part.text
  })}</p>
}
function BlogDate({published}:{published:string}) {
  return <time dateTime={published}>{new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(published+'T12:00:00Z'))}</time>
}

export function BlogRoute() {
  const { slug } = useParams()
  const [searchParams]=useSearchParams()
  const requestedPage=Number.parseInt(searchParams.get('page')??'1',10)
  const page=Number.isFinite(requestedPage)&&requestedPage>0?requestedPage:1
  const { session, loading } = useAuth()
  const [posts,setPosts]=useState<BlogPost[]>(()=>window.__VIMBRE_BLOG__??[]),[fetching,setFetching]=useState(!window.__VIMBRE_BLOG__),[error,setError]=useState('')
  useEffect(()=>{const abort=new AbortController();void fetch('/api/blog',{signal:abort.signal}).then(async r=>{if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data))throw Error();setPosts(data);setFetching(false)}).catch(()=>{if(!abort.signal.aborted){if(!window.__VIMBRE_BLOG__)setError('Articles could not be loaded. Please reload this page to try again.');setFetching(false)}});return()=>abort.abort()},[])
  return <BlogPage slug={slug} page={page} authenticated={Boolean(session)} loading={loading}posts={posts}fetching={fetching}error={error}/>
}
export function BlogPage({slug,page=1,authenticated=false,loading=false,posts=blogPosts,fetching=false,error=''}:{slug?:string;page?:number;authenticated?:boolean;loading?:boolean;posts?:BlogPost[];fetching?:boolean;error?:string}) {
  const post = posts.find(p=>p.slug===slug)
  const missing = Boolean(slug && !post)
  const sortedPosts=[...posts].sort((a,b)=>b.published.localeCompare(a.published))
  const totalPages=Math.max(1,Math.ceil(sortedPosts.length/BLOG_PAGE_SIZE))
  const currentPage=Math.min(Math.max(Math.trunc(page)||1,1),totalPages)
  const visiblePosts=sortedPosts.slice((currentPage-1)*BLOG_PAGE_SIZE,currentPage*BLOG_PAGE_SIZE)
  const title = missing ? 'Article not found | Vimbre' : post ? post.title+' | Vimbre' : 'Blog | Vimbre'
  const description = post?.description ?? 'Articles on decisions, work context and handovers from Vimbre.'
  const canonical = 'https://vimbre.com/blog'+(post?'/'+post.slug:currentPage>1?'?page='+currentPage:'')
  useEffect(()=>{
    if(!window.location.hash)window.scrollTo({top:0,left:0,behavior:'instant'})
  },[slug,currentPage])
  useEffect(()=>{
    document.title=title
    const changes:{element:Element;attribute:string;old:string|null;created:boolean}[]=[]
    function set(selector:string,tag:string,key:string,value:string,attribute:string){let element=document.head.querySelector(selector);const created=!element;if(!element){element=document.createElement(tag);element.setAttribute(key,value);document.head.append(element)}changes.push({element,attribute,old:element.getAttribute(attribute),created});element.setAttribute(attribute,attribute==='href'?canonical:selector.includes('description')?description:selector.includes('robots')?(missing?'noindex':'index,follow'):selector.includes('url')?canonical:selector.includes('type')?(post?'article':'website'):title)}
    set('link[rel="canonical"]','link','rel','canonical','href')
    set('meta[name="description"]','meta','name','description','content')
    set('meta[name="robots"]','meta','name','robots','content')
    for(const key of ['title','description','url','type'])set(`meta[property="og:${key}"]`,'meta','property',`og:${key}`,'content')
    for(const key of ['title','description'])set(`meta[name="twitter:${key}"]`,'meta','name',`twitter:${key}`,'content')
    return()=>{for(const c of changes){if(c.created)c.element.remove();else if(c.old===null)c.element.removeAttribute(c.attribute);else c.element.setAttribute(c.attribute,c.old)}}
  },[title,description,canonical,missing,post])

  // Keep one JSON-LD graph in <head> on client-side blog navigation.
  // Server-rendered pages already provide this element; never render a second body copy.
  useEffect(()=>{
    if(missing||fetching||error)return
    const id='vimbre-blog-schema'
    let element=document.getElementById(id)
    if(!element){element=document.createElement('script');element.id=id;element.setAttribute('type','application/ld+json');document.head.appendChild(element)}
    element.textContent=serializeStructuredData(post ? articleData(post) : blogIndexData())
  },[post,missing,fetching,error])

  return <div className="rs-site" data-theme="light"><LandingHeader authenticated={authenticated} loading={loading}/><main className={`rs-section${slug?' rs-blog-article-main':''}`}><div className={`rs-container rf-blog${!slug?' rf-blog-index':''}`}>
    {fetching?<p role="status">Loading articles…</p>:error?<p role="alert">{error}</p>:missing?<><h1 tabIndex={-1}>Article not found</h1><Link to="/blog">Back to Blog</Link></>:post?<article><Link className="rs-text-link" to="/blog">← Blog</Link><h1 tabIndex={-1}>{post.title}</h1><p className="rf-blog-meta"><a href={blogAuthor.url} rel="author">{blogAuthor.name}</a> · <BlogDate published={post.published}/></p><p className="rf-blog-description">{post.description}</p><ArticleImage value={post.featuredImage} featured/>{post.sections.map(section=><section key={section.heading}><h2>{section.heading}</h2>{section.paragraphs.map((paragraph,i)=><ArticleParagraph key={i} value={paragraph}/>)}<ArticleImage value={section.image}/></section>)}{post.template&&<section className="guide-template"><h2>Free, reusable template</h2><p>Download the plain text template to edit in your preferred document tool, or select the text below. Replace the bracketed prompts with your own details.</p><a className="rs-button" href={'/api/blog?format=template&slug='+post.slug} download>Download template (.txt)</a><pre>{post.template}</pre></section>}{post.faq?.length&&<section><h2>Frequently asked questions</h2>{post.faq.map(item=><div key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></div>)}</section>}<section className="blog-product-cta" aria-labelledby="blog-cta-heading"><h2 id="blog-cta-heading">Keep decisions and handovers in one place</h2><p>Use Vimbre to turn conversations into a shared record of decisions, next steps and who owns them.</p><Link className="rs-button" to={authenticated?'/app':'/signup'}>{authenticated?'Go to workspace':'Start free with Vimbre'} <span aria-hidden="true">→</span></Link></section><aside className="guide-related"><h2>Related articles</h2><ul>{posts.filter(item=>item.slug!==post.slug).map(item=><li key={item.slug}><Link to={'/blog/'+item.slug}>{item.title}</Link></li>)}</ul></aside></article>:<><div className="rf-blog-intro"><h1 tabIndex={-1}>Blog</h1></div>{posts.length?<><div className="rf-blog-list">{visiblePosts.map((p,i)=>{const hasImage=Boolean(blogImage(p.featuredImage));return <article key={p.slug} className={currentPage===1&&i===0&&hasImage?'rf-blog-featured':undefined}>{hasImage&&<Link className="rf-blog-image-link" to={'/blog/'+p.slug} aria-label={`Read ${p.title}`}><ArticleImage value={p.featuredImage}/></Link>}<div className="rf-blog-card-copy"><BlogDate published={p.published}/><h2><Link to={'/blog/'+p.slug}>{p.title}</Link></h2><p>{p.description}</p><Link className="rs-text-link" to={'/blog/'+p.slug}>Read article <span aria-hidden="true">→</span></Link></div></article>})}</div>{totalPages>1&&<nav className="rf-blog-pagination" aria-label="Blog pages">{currentPage>1&&<Link to={currentPage===2?'/blog':'/blog?page='+(currentPage-1)}>Previous</Link>}{Array.from({length:totalPages},(_,i)=>i+1).map(number=><Link key={number} to={number===1?'/blog':'/blog?page='+number} aria-current={number===currentPage?'page':undefined}>{number}</Link>)}{currentPage<totalPages&&<Link to={'/blog?page='+(currentPage+1)}>Next</Link>}</nav>}</>:<p className="rf-blog-empty">No articles published yet.</p>}</>}

  </div></main><footer className="rs-footer"><div className="rs-container blog-footer"><Link className="blog-footer-home" to="/"><span aria-hidden="true">←</span>Back to website</Link><nav aria-label="Footer"><Link to={homeSections.product}>Product demo</Link><Link to={homeSections.howItWorks}>How it works</Link><Link to={homeSections.pricing}>Pricing</Link><Link to={homeSections.integrations}>Integrations</Link><Link to="/blog">Blog</Link><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms and conditions</Link><Link to="/careers">Careers</Link><Link to="/faq">FAQ</Link><CookieSettingsLink /></nav></div></footer></div>
}
