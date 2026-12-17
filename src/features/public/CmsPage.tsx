import {useEffect,useState} from 'react'
import {watchVerifiedPublicPage} from '../../lib/analytics'
import {useLocation} from 'react-router-dom'
import {useAuth} from '../auth/AuthProvider'
import {PublicFrame} from './PublicFrame'
import {cmsFaq} from '../../lib/cms-faq.mjs'
import {faqData,serializeStructuredData} from '../../lib/public-structured-data.mjs'
import {blogImage} from '../../lib/blog-image.mjs'
import {blogRichDocument,blogRichLink,blogRichTags} from '../../lib/blog-rich.mjs'
import {createElement} from 'react'
import type {ReactNode} from 'react'
import './cms-page.css'
interface Image{url:string;alt:string}
interface Section{heading:string;paragraphs:string[];image?:Image}
interface CmsData{faq?:{question:string;answer:string}[];slug:string;title:string;description:string;sections:Section[];featuredImage?:Image;seoTitle?:string;metaDescription?:string;robots?:string}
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
 useEffect(()=>{
  const existing=document.getElementById('cms-faq-schema');existing?.remove()
  const faq=cmsFaq(page?.faq)
  if(!faq.length||page?.slug!==slug)return
  const script=document.createElement('script');script.id='cms-faq-schema';script.type='application/ld+json';script.textContent=serializeStructuredData(faqData(faq.map(item=>[item.question,item.answer])));document.head.append(script)
  return()=>script.remove()
 },[page,slug])
 useEffect(()=>{if(page?.slug!==slug)return;return watchVerifiedPublicPage('/'+slug,'cms')},[page?.slug,slug])
 const faq=cmsFaq(page?.faq)
 const image=(p?:Image)=>{const i=blogImage(p);return i?<img className="cms-page-image" src={i.url} alt={i.alt} loading="lazy"/>:null}
 return <PublicFrame authenticated={Boolean(session)} loading={loading}>
  {fetching&&!page?<section className="rs-section"><div className="rs-container" role="status">Loading page…</div></section>:
   page?<section className="rs-section cms-page"><div className="rs-container cms-page-inner"><header className="cms-page-heading"><p className="rs-eyebrow">Vimbre</p><h1 tabIndex={-1}>{page.title}</h1><p className="cms-page-description">{page.description}</p></header>{image(page.featuredImage)}{page.sections.map((section,i)=><section className="cms-page-section" key={i}><h2>{section.heading}</h2>{section.paragraphs.map((v,j)=><Rich key={j} value={v}/>)}{image(section.image)}</section>)}{faq.length>0&&<section className="cms-page-section" aria-labelledby="cms-faq-heading"><h2 id="cms-faq-heading">Frequently asked questions</h2>{faq.map(item=><div key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></div>)}</section>}</div></section>:
   <section className="rs-section"><div className="rs-container"><h1>Page not found</h1><p>This page is not published.</p></div></section>}
 </PublicFrame>
}
