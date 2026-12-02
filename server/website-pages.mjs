import {blogRichHtml,blogRichEscape as escape} from '../src/lib/blog-rich.mjs'
import {cmsFaq} from '../src/lib/cms-faq.mjs'
import {faqData,serializeStructuredData} from '../src/lib/public-structured-data.mjs'
import {blogImage} from '../src/lib/blog-image.mjs'
const safeSlug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const cmsPath=path=>typeof path==='string'&&/^\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path)
export async function publishedCmsPages(slug=null){
 const url=process.env.SUPABASE_URL||process.env.VITE_SUPABASE_URL
 const key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.VITE_SUPABASE_PUBLISHABLE_KEY
 if(!url||!key)throw Error('CMS configuration unavailable')
 const result=await fetch(url+'/rest/v1/rpc/website_pages',{method:'POST',
  headers:{apikey:key,'Content-Type':'application/json'},
  body:JSON.stringify({p_slug:slug}),signal:AbortSignal.timeout(8000)})
 if(!result.ok)throw Error('CMS pages temporarily unavailable')
 const data=await result.json()
 if(slug!==null)return data&&typeof data==='object'&&!Array.isArray(data)?data:null
 if(!Array.isArray(data))throw Error('CMS pages unavailable')
 return data.filter(page=>page&&safeSlug.test(page.slug))
}
export const cmsNavigation=(pages,location)=>pages
 .filter(page=>page&&(location==='header'?page.showHeader===true:page.showFooter===true))
 .map(page=>({path:'/'+page.slug,label:String(page.navigationLabel||page.title).slice(0,45),
  ...(page.menuPlacement?{menuPlacement:page.menuPlacement}:{}),...(page.parentMenu?{parentMenu:page.parentMenu}:{})}))
 .slice(0,16)
const imageHtml=value=>{const pic=blogImage(value);return pic?'<img class="cms-page-image" src="'+escape(pic.url)+'" alt="'+escape(pic.alt)+'" loading="lazy" decoding="async">':''}
export function cmsContent(page){
 if(!page||!safeSlug.test(page.slug))return '<h1>Page not found</h1>'
 const faq=cmsFaq(page.faq)
 const sections=Array.isArray(page.sections)?page.sections.slice(0,30):[]
 return '<section class="rs-section cms-page" aria-labelledby="cms-title"><div class="rs-container cms-page-inner">'+
 '<header class="cms-page-heading"><p class="rs-eyebrow">Vimbre</p><h1 id="cms-title">'+escape(page.title)+'</h1><p class="cms-page-description">'+escape(page.description)+'</p></header>'+
 imageHtml(page.featuredImage)+
 sections.map(section=>'<section class="cms-page-section"><h2>'+escape(section.heading)+'</h2>'+
 (Array.isArray(section.paragraphs)?section.paragraphs.slice(0,30).map(paragraph=>{const rich=blogRichHtml(paragraph);return rich===null?'<p>'+escape(paragraph)+'</p>':'<div class="blog-rich-content">'+rich+'</div>'}).join(''):'')+
 imageHtml(section.image)+'</section>').join('')+(faq.length?'<section class="cms-page-section" aria-labelledby="cms-faq-heading"><h2 id="cms-faq-heading">Frequently asked questions</h2>'+faq.map(item=>'<div><h3>'+escape(item.question)+'</h3><p>'+escape(item.answer)+'</p></div>').join('')+'</section>':'')+'</div></section>'
}
function putMeta(html,selectorRegex,value){
 return html.replace(selectorRegex,(_,before)=>before+escape(value))
}
/** Add crawlable links to the rendered HTML without exposing unpublished pages. */
export function injectCmsNav(html,pages){
 const header=cmsNavigation(pages,'header')
 const footer=cmsNavigation(pages,'footer')
 const anchors=items=>items.map(item=>'<a href="'+escape(item.path)+'">'+escape(item.label)+'</a>').join('')
 if(header.length){
  html=html.replace(/(<nav id="rs-navigation"[^>]*>)/i,(_,start)=>start+anchors(header))
 }
 if(footer.length){
  const links=footer.map(item=>'<li><a href="'+escape(item.path)+'">'+escape(item.label)+'</a></li>').join('')
  const group='<div class="public-footer-group"><h2>Pages</h2><ul>'+links+'</ul></div>'
  if(html.includes('class="public-footer-links"')){
   html=html.replace(/(<\/nav>)(?=[\s\S]*?<\/footer>)/i,match=>match) // preserve existing nested navigation
   html=html.replace(/(<nav class="public-footer-links"[^>]*>[\s\S]*?)(<\/nav>)/i,(_,start,end)=>start+group+end)
  }else html=html.replace(/(<nav aria-label="Footer">)([\s\S]*?)(<\/nav>)/i,(_,start,body,end)=>start+body+anchors(footer)+end)
 }
 return html
}
export function cmsHtml(shell,page,navigation={header:[],footer:[]}){
 const canonical='https://vimbre.com/'+page.slug,title=(page.seoTitle||page.title+' | Vimbre'),
 description=page.metaDescription||page.description,robots=page.robots||'index,follow'
 let html=shell.replace('<!--VIMBRE_CMS_CONTENT-->',()=>cmsContent(page))
 html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+escape(title)+'</title>')
 html=html.replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+escape(page.canonical||canonical)+'">')
 for(const type of ['description','og:description','twitter:description']){
  const attr=type.startsWith('og:')?'property':'name'
  html=putMeta(html,new RegExp('(<meta '+attr+'="'+type+'" content=")[^"]*','g'),description)
 }
 for(const type of ['og:title','twitter:title'])html=putMeta(html,new RegExp('(<meta '+(type.startsWith('og:')?'property':'name')+'="'+type+'" content=")[^"]*','g'),title)
 html=putMeta(html,/(<meta property="og:url" content=")[^"]*/g,canonical)
 if(page.featuredImage){const image=blogImage(page.featuredImage);if(image){html=putMeta(html,/(<meta property="og:image" content=")[^"]*/g,image.url)}}
 html=html.replace('</head>','<meta name="robots" content="'+escape(robots)+'"><style>.cms-page-inner{max-width:900px}.cms-page-heading h1{font-size:clamp(38px,5vw,62px);letter-spacing:-.035em}.cms-page-description{font-size:19px;line-height:1.65;color:#526579}.cms-page-section{margin:42px 0}.cms-page-section p{line-height:1.7}.cms-page-image{width:100%;height:auto;max-height:550px;object-fit:contain;margin:20px 0;border-radius:14px}.cms-page-section table{border-collapse:collapse;width:100%}.cms-page-section td,.cms-page-section th{border:1px solid #ccd6e3;padding:10px}.cms-page-section a{color:#2563eb}</style></head>')
 const faq=cmsFaq(page.faq)
 if(faq.length)html=html.replace('</head>',()=>'<script id="cms-faq-schema" type="application/ld+json">'+serializeStructuredData(faqData(faq.map(item=>[item.question,item.answer])))+'</script></head>')
 const nav=entries=>entries.map(item=>'<a href="'+escape(item.path)+'">'+escape(item.label)+'</a>').join('')
 html=html.replace('<!--VIMBRE_CMS_HEADER-->',()=>nav(navigation.header||[]))
 html=html.replace('<!--VIMBRE_CMS_FOOTER-->',()=>nav(navigation.footer||[]))
 html=injectCmsNav(html,[...(navigation.header||[]).map(link=>({slug:link.path.slice(1),title:link.label,showHeader:true})),...(navigation.footer||[]).map(link=>({slug:link.path.slice(1),title:link.label,showFooter:true}))])
 return html
}
