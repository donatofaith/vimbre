import {useEffect,useState} from 'react'
import {useLocation} from 'react-router-dom'
import {useAuth} from '../auth/AuthProvider'
import {PublicFrame} from './PublicFrame'
import {blogImage} from '../../lib/blog-image.mjs'
import {blogRichDocument,blogRichLink,blogRichTags} from '../../lib/blog-rich.mjs'
import {createElement} from 'react'
import type {ReactNode} from 'react'
import './cms-page.css'
interface Image{url:string;alt:string}
interface Section{heading:string;paragraphs:string[];image?:Image}
interface CmsData{slug:string;title:string;description:string;sections:Section[];featuredImage?:Image;seoTitle?:string;metaDescription?:string;robots?:string}
declare global {interface Window{__VIMBRE_CMS_PAGE__?:CmsData}}
function Rich({value}:{value:string}){
 const doc=blogRichDocument(value)
 if(!doc)return <p>{value}</p>
 function render(node:{type:string;text?:string;href?:string;children?:any[]},key:string,level=0):ReactNode{
  if(!node||level>18)return null
  if(node.type==='text')return String(node.text??'')
  if(node.type==='br')return <br key={key}/>
  const children=(node.children??[]).slice(0,1000).map((v,i)=>render(v,key+'-'+i,level+1))
  if(!blogRichTags.has(node.type))return children
  if(node.type==='a'){const link=blogRichLink(node.href);return link?createElement('a',{key,href:link,rel:'noopener noreferrer'},...children):children}
  return createElement(node.type,{key},...children)
 }
 return <div className="blog-rich-content">{doc.blocks.slice(0,1000).map((node,i)=>render(node,String(i)))}</div>
}
export function CmsPage(){
 const {pathname}=useLocation(),slug=pathname.slice(1)
 const {session,loading}=useAuth()
 const [page,setPage]=useState<CmsData|null>(window.__VIMBRE_CMS_PAGE__?.slug===slug?window.__VIMBRE_CMS_PAGE__:null)
 const [fetching,setFetching]=useState(!page)
 useEffect(()=>{
  const injected=window.__VIMBRE_CMS_PAGE__
  if(injected?.slug===slug){
   setPage(injected)
   setFetching(false)
   return
  }
  let active=true;const controller=new AbortController()
  setPage(null)
  setFetching(true)
  void fetch('/api/cms-pages?slug='+encodeURIComponent(slug),{signal:controller.signal})
   .then(async r=>{if(!r.ok)throw Error();return r.json()})
   .then(data=>{if(active)setPage(data.page??null)})
   .catch(()=>{if(active)setPage(null)})
   .finally(()=>{if(active)setFetching(false)})
  return()=>{active=false;controller.abort()}
 },[slug])
 useEffect(()=>{if(!page)return;document.title=page.seoTitle||page.title+' | Vimbre';document.querySelector('link[rel=canonical]')?.setAttribute('href','https://vimbre.com/'+page.slug)},[page])
 const image=(p?:Image)=>{const i=blogImage(p);return i?<img className="cms-page-image" src={i.url} alt={i.alt} loading="lazy"/>:null}
 return <PublicFrame authenticated={Boolean(session)} loading={loading}>
  {fetching&&!page?<section className="rs-section"><div className="rs-container" role="status">Loading page…</div></section>:
   page?<section className="rs-section cms-page"><div className="rs-container cms-page-inner"><header className="cms-page-heading"><p className="rs-eyebrow">Vimbre</p><h1 tabIndex={-1}>{page.title}</h1><p className="cms-page-description">{page.description}</p></header>{image(page.featuredImage)}{page.sections.map((section,i)=><section className="cms-page-section" key={i}><h2>{section.heading}</h2>{section.paragraphs.map((v,j)=><Rich key={j} value={v}/>)}{image(section.image)}</section>)}</div></section>:
   <section className="rs-section"><div className="rs-container"><h1>Page not found</h1><p>This page is not published.</p></div></section>}
 </PublicFrame>
}
