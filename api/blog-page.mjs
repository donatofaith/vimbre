import {readMarketingRelease} from '../server/marketing-release.mjs'
import {renderMarketing} from '../server/marketing-snippets.mjs'
import {articleData,blogIndexData,structuredData} from '../src/lib/public-structured-data.mjs'
import {readFileSync}from 'node:fs'
import {publishedPosts,blogContent,escape}from '../server/website-blog.mjs'
async function postsForPage() {
  try {
    return await publishedPosts()
  } catch (error) {
    if (process.env.VERCEL_ENV !== 'preview') throw error
    return JSON.parse(readFileSync(new URL('./generated/blog-preview-posts.json', import.meta.url), 'utf8'))
  }
}

export default async function handler(req,res){res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;return res.end()}try{const url=new URL(req.url,'https://vimbre.com');let slug=url.searchParams.get('slug')??'';if(!slug&&url.pathname.startsWith('/blog/'))slug=decodeURIComponent(url.pathname.slice(6)).replace(/\/$/,'');if(slug&&!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)){res.statusCode=404;return res.end('<h1>Article not found</h1>')}const [posts,release]=await Promise.all([postsForPage(),readMarketingRelease()]),post=posts.find(p=>p.slug===slug),missing=Boolean(slug&&!post),canonical='https://vimbre.com/blog'+(slug?'/'+slug:''),title=missing?'Article not found | Vimbre':post?post.title+' | Vimbre':'Blog | Vimbre',description=post?.description??'Articles on decisions, work context and handovers from Vimbre.';let html=readFileSync(new URL('./generated/blog-shell.html',import.meta.url),'utf8');if(!slug)html=html.replace('class="rs-container rf-blog"','class="rs-container rf-blog rf-blog-index"');html=html.replace('<!--VIMBRE_BLOG_CONTENT-->',()=>blogContent(posts,slug)).replace(/<title>.*?<\/title>/,()=>'<title>'+escape(title)+'</title>').replace(/<link rel="canonical"[^>]*>/,()=>'<link rel="canonical" href="'+escape(canonical)+'"/>').replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*/g,(_,prefix)=>prefix+escape(description)).replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*/g,(_,prefix)=>prefix+escape(title)).replace(/(<meta property="og:url" content=")[^"]*/,'$1'+canonical).replace(/(<meta property="og:type" content=")[^"]*/,'$1'+(post?'article':'website'));html=html.replace('</head>',()=>'<script>window.__VIMBRE_BLOG__='+JSON.stringify(posts).replaceAll('<','\\u003c')+'</script>'+(missing?'<meta name="robots" content="noindex">':structuredData(post?articleData(post):blogIndexData()))+'</head>');if(!missing&&release)html=renderMarketing(html,slug?'/blog/'+slug:'/blog',release);res.statusCode=missing?404:200;return res.end(req.method==='HEAD'?'':html)}catch{res.statusCode=503;return res.end('<!doctype html><html lang="en"><head><title>Blog | Vimbre</title><meta name="robots"content="noindex"></head><body><h1>Blog is temporarily unavailable</h1><p>Please try again shortly.</p><a href="/">Back to Vimbre</a></body></html>')}}

