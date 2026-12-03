import {publishedPosts}from '../server/website-blog.mjs'
import {readFileSync} from 'node:fs'

async function postsForBlog() {
  try { return await publishedPosts() }
  catch (error) {
    if (process.env.VERCEL_ENV !== 'preview') throw error
    return JSON.parse(readFileSync(new URL('./generated/blog-preview-posts.json', import.meta.url), 'utf8'))
  }
}

export default async function handler(req,res){res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Robots-Tag','noindex, nofollow');if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;return res.end()}try{const u=new URL(req.url,'https://vimbre.com');if(u.searchParams.get('format')==='capabilities'){res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Access-Control-Allow-Origin','*');return res.end(req.method==='HEAD'?'':JSON.stringify({rich_text_version:1,tables:true,image_only_sections:true}))}const posts=await postsForBlog();if(u.searchParams.get('format')==='template'){const slug=u.searchParams.get('slug')??'',post=posts.find(p=>p.slug===slug);if(!post?.template){res.statusCode=404;return res.end()}res.setHeader('Content-Type','text/plain; charset=utf-8');res.setHeader('Content-Disposition','attachment; filename="'+post.slug+'.txt"');return res.end(req.method==='HEAD'?'':post.template)}res.setHeader('Content-Type','application/json');return res.end(req.method==='HEAD'?'':JSON.stringify(posts))}catch{res.statusCode=503;res.setHeader('Content-Type','application/json');return res.end('{"error":"unavailable"}')}}
