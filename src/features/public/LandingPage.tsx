import {AnimatedCTA} from './AnimatedCTA'
import {LandingTourLink} from './LandingTourLink'
import {useEffect,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import {HeroHeadline} from './HeroHeadline'
import {PublicFrame} from './PublicFrame'
import {FAQ,IntegrationList,Pricing} from './PublicSections'
import {Walkthrough} from './Walkthrough'
import {walkthrough} from './walkthrough.config'
import {heroDescription} from './public-content'
import {schema} from './landing-content'
import {ContactSection} from './ContactSection'
import {WebsiteSupport} from './WebsiteSupport'
import {trackMarketing,signupUrl} from './marketing-analytics'
export function LandingPage({authenticated=false,loading=false}:{authenticated?:boolean;loading?:boolean}){const [active,setActive]=useState(0),[paused,setPaused]=useState(false),[heroActive,setHeroActive]=useState(0),[heroPaused,setHeroPaused]=useState(false);const tourStarted=useRef(false)
 const lastStep=walkthrough.length-1
 useEffect(()=>{
   if(paused)return
   const media=window.matchMedia('(prefers-reduced-motion: reduce)')
   let timer:ReturnType<typeof setTimeout>|undefined
   const visible=new Set<Element>()
   function sync(){
     clearTimeout(timer)
     if(media.matches){setPaused(true);return}
     if(document.hidden||!visible.size)return
     timer=setTimeout(()=>{
       if(active<lastStep){setActive(active+1);return}
       setPaused(true)
       if(tourStarted.current){trackMarketing('tour_complete',{});tourStarted.current=false}
     },5000)
   }
   const observer=new IntersectionObserver(entries=>{
     for(const entry of entries){
       if(entry.isIntersecting)visible.add(entry.target)
       else visible.delete(entry.target)
     }
     sync()
   },{threshold:.2})
   document.querySelectorAll('.public-walkthrough').forEach(element=>observer.observe(element))
   media.addEventListener('change',sync)
   document.addEventListener('visibilitychange',sync)
   return()=>{clearTimeout(timer);observer.disconnect();media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync)}
 },[active,lastStep,paused])
 useEffect(()=>{
   if(heroPaused)return
   const media=window.matchMedia('(prefers-reduced-motion: reduce)')
   let timer:ReturnType<typeof setTimeout>|undefined
   let visible=false
   function sync(){
     clearTimeout(timer)
     if(media.matches||document.hidden||!visible)return
     timer=setTimeout(()=>setHeroActive(index=>(index+1)%walkthrough.length),5000)
   }
   const node=document.querySelector('.public-hero-preview')
   if(!node)return
   const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);sync()},{threshold:.2})
   observer.observe(node)
   media.addEventListener('change',sync)
   document.addEventListener('visibilitychange',sync)
   return()=>{clearTimeout(timer);observer.disconnect();media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync)}
 },[heroActive,heroPaused])
 useEffect(()=>{
   document.querySelector<HTMLIFrameElement>('.public-hero-preview iframe')?.contentWindow?.postMessage({type:'vimbre:hero-scroll',position:heroActive%3},window.location.origin)
 },[heroActive])
 useEffect(()=>{
   function play(){
     tourStarted.current=true
     setActive(0)
     setPaused(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
     trackMarketing('tour_start',{})
     trackMarketing('hero_demo_run',{})
   }
   window.addEventListener('vimbre:tour-start',play)
   if(window.location.hash==='#product-demo')play()
   return()=>window.removeEventListener('vimbre:tour-start',play)
 },[])
 const signup=signupUrl();return <PublicFrame authenticated={authenticated} loading={loading}><section className="rs-hero public-hero" aria-labelledby="hero-title"><div className="rs-container"><p className="rs-eyebrow public-hero-eyebrow"><span>Work continuity software</span></p><HeroHeadline index={heroActive}/><p className="rs-hero-subhead">{heroDescription}</p><div className="rs-actions">{authenticated?<Link className="rs-button" to="/app" onClick={()=>trackMarketing('cta_click',{location:'hero'})}>Go to workspace</Link>:<Link className="rs-button" to={signup} onClick={()=>trackMarketing('cta_click',{location:'hero'})}>Start free</Link>}<LandingTourLink button>Take the product tour →</LandingTourLink></div><div className="public-hero-card public-hero-preview" onFocusCapture={()=>setHeroPaused(true)} onBlurCapture={()=>setHeroPaused(false)} onMouseEnter={()=>setHeroPaused(true)} onMouseLeave={()=>setHeroPaused(false)} data-hub-scene={heroActive%3}><div className="public-card-bar"><span>Demo workspace</span><span>My day</span></div><div className="public-hub-frame public-live-demo"><iframe src="/demo/index.html?step=tasks&embed=1&hero=1" title="My day — Demo workspace" loading="eager" sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer"/><noscript><img src="/walkthrough/tasks-mobile.png" alt="My day in the Demo workspace"/></noscript></div><div className="public-hero-progress" aria-hidden="true">{[0,1,2].map(index=><span key={index} className={index===heroActive%3?"is-active":undefined}/>)}</div></div></div></section><section id="product" className="rs-section public-intro"><div className="rs-container"><h2>What is Vimbre?</h2><p>Vimbre keeps the context behind your work, so whoever picks it up next knows what was decided and why.</p><div className="public-link-grid">{[['Handovers','/use-cases/handover','Pick up the work with its priorities and next steps.'],['Decisions','/use-cases/decisions','Keep what was agreed and the reason behind it.'],['Workday planner','/use-cases/workday-planner','Choose what deserves attention today.']].map(([name,to,copy])=><Link to={to} key={to}><h3>{name}<svg className="public-card-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></h3><p>{copy}</p></Link>)}</div></div></section><section id="product-demo" tabIndex={-1} aria-labelledby="product-demo-title" className="rs-section public-product"><div className="rs-container"><h2 id="product-demo-title">See how Vimbre works</h2><p className="public-product-intro">Follow a conversation through review, tasks and a clear handover.</p><Walkthrough onInteract={()=>setPaused(true)} active={active} onChange={i=>{setActive(i);setPaused(true)}}/></div></section><section className="rs-section"><div className="rs-container"><h2>Who is Vimbre for?</h2><div className="public-link-grid">{[['Individuals','/for-individuals','Your own tasks, notes and decisions.'],['Sole founders','/for-founders','Client work and business commitments.'],['Companies','/for-companies','Team context, continuity and reviewed cover.']].map(([name,to,copy])=><Link to={to} key={to}><h3>{name}<svg className="public-card-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></h3><p>{copy}</p></Link>)}</div></div></section><section id="integrations" className="rs-section public-integrations-section"><div className="rs-container"><h2>What does Vimbre work with?</h2><p>Choose the records to bring in. Connections depend on provider setup and company permission.</p><IntegrationList/></div></section><section id="pricing" className="rs-section rs-pricing-section"><div className="rs-container"><h2>How much does Vimbre cost?</h2><Pricing authenticated={authenticated} showNotes={false}/><Link to="/pricing">Compare plans →</Link></div></section><section id="questions" className="rs-section"><div className="rs-container rs-faq"><div><h2>What else would you like to know?</h2></div><FAQ/></div></section><AnimatedCTA/><ContactSection/><WebsiteSupport/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/></PublicFrame>}
