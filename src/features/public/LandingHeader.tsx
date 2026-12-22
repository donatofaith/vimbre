import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {trackMarketing,signupUrl} from './marketing-analytics'
import './public-polish.css'
import {homeSections} from './public-navigation'
import { BrandLogo } from '../../components/ui/BrandLogo'
import {useCmsNavigation} from './use-cms-navigation'
import { marketplaceTools, publicToolPath } from '../marketplace/registry'

const templateLinks = [
  { path: '/annual-leave-handover-template', label: 'Annual leave handover' },
  { path: '/handover-form-template', label: 'Handover form' },
  { path: '/meeting-minutes-template', label: 'Meeting minutes' },
  { path: '/project-handover-template', label: 'Project handover' },
  { path: '/work-handover-template', label: 'Work handover' },
] as const

function HoverDropdown({id,label,children,activeDropdown,setActiveDropdown,to}:{id,label,children,activeDropdown,setActiveDropdown,to}:{id:string;label:string;children:ReactNode;activeDropdown:string|null;setActiveDropdown:(id:string|null|((current:string|null)=>string|null))=>void;to?:string}){
  const open=activeDropdown===id
  const closeTimer=useRef<number|undefined>(undefined)
  const submenuId=`public-menu-${id.replace(/[^a-z0-9-]/gi,'-')}`
  function cancelClose(){if(closeTimer.current!==undefined)window.clearTimeout(closeTimer.current)}
  function scheduleClose(){cancelClose();closeTimer.current=window.setTimeout(()=>setActiveDropdown(current=>current===id?null:current),150)}
  return <details className="rs-nav-dropdown" open={open} onMouseEnter={()=>{cancelClose();setActiveDropdown(id)}} onMouseLeave={scheduleClose} onFocus={()=>{cancelClose();setActiveDropdown(id)}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))scheduleClose()}} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();setActiveDropdown(null);event.currentTarget.querySelector('summary')?.focus()}}}>
    {to ? <div className="rs-nav-dropdown-heading"><Link to={to} onClick={()=>{onNavigate?.();setActiveDropdown(null)}}>{label}</Link><button type="button" aria-label={`Show ${label} menu`} aria-expanded={open} aria-controls={submenuId} onClick={()=>{cancelClose();setActiveDropdown(open?null:id)}} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();setActiveDropdown(id);requestAnimationFrame(()=>document.getElementById(submenuId)?.querySelector<HTMLElement>('a')?.focus())}}}><span aria-hidden="true">⌄</span></button></div> : <summary aria-expanded={open} aria-controls={submenuId} onClick={event=>{event.preventDefault();cancelClose();setActiveDropdown(open?null:id)}} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();setActiveDropdown(id);requestAnimationFrame(()=>document.getElementById(submenuId)?.querySelector<HTMLElement>('a')?.focus())}}}>{label}</summary>}
    <div className="rs-nav-submenu" id={submenuId} onClick={event => { if ((event.target as HTMLElement).closest("a")) setActiveDropdown(null) }}>{children}</div>
  </details>
}

export function LandingHeader({ authenticated = false, loading = false }: { authenticated?: boolean; loading?: boolean }) {
  const {pathname}=useLocation()
  const cmsNavigation=useCmsNavigation()
  const templateChildren=cmsNavigation.header.filter(item=>item.menuPlacement==='child'&&item.parentMenu==='templates')
  const cmsParents=cmsNavigation.header.filter(item=>item.menuPlacement==='parent')
  const cmsDirect=cmsNavigation.header.filter(item=>item.menuPlacement!=='parent'&&item.menuPlacement!=='child')
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string|null>(null)
  const [scrolled, setScrolled] = useState(false)
  const menu = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (activeDropdown) setActiveDropdown(null)
        if (menuOpen) { setMenuOpen(false); menu.current?.focus() }
      }
    }
    const closeOutside = (event: PointerEvent) => {
      const nav = document.getElementById('rs-navigation')
      if (activeDropdown && nav && !nav.contains(event.target as Node)) setActiveDropdown(null)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('pointerdown', closeOutside)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('pointerdown', closeOutside)
    }
  }, [menuOpen, activeDropdown])
  return <header className={`rs-header${scrolled ? ' rs-header-scrolled' : ''}`}>
    <div className="rs-container rs-header-inner">
      <Link className="rs-brand" to="/" aria-label="Vimbre home"><BrandLogo /></Link>
      <nav id="rs-navigation" className={`rs-nav${menuOpen ? ' rs-nav-open' : ''}`} aria-label="Public">
        {[['Product', homeSections.product], ['How it works', homeSections.howItWorks], ['Pricing', homeSections.pricing], ['Integrations', homeSections.integrations]].map(([label, href]) => <Link key={label} to={href} onClick={() => setMenuOpen(false)}>{label}</Link>)}
        <HoverDropdown id="marketplace" label="Marketplace" to="/marketplace" onNavigate={()=>setMenuOpen(false)} activeDropdown={activeDropdown} setActiveDropdown={setActiveDropdown}>
          {marketplaceTools.map(tool=><Link key={tool.slug} to={publicToolPath(tool.slug)} onClick={() => {setMenuOpen(false);setActiveDropdown(null)}}>{tool.name}</Link>)}
        </HoverDropdown>
        <HoverDropdown id="templates" label="Templates" activeDropdown={activeDropdown} setActiveDropdown={setActiveDropdown}>
          {templateLinks.map(item=><Link key={item.path} to={item.path} aria-current={pathname===item.path?'page':undefined} onClick={()=>setMenuOpen(false)}>{item.label}</Link>)}
          {templateChildren.map(item=><Link key={item.path} to={item.path} aria-current={pathname===item.path?'page':undefined} onClick={()=>setMenuOpen(false)}>{item.label}</Link>)}
        </HoverDropdown>
        <Link to="/blog" aria-current={pathname.startsWith('/blog')?'page':undefined} onClick={()=>setMenuOpen(false)}>Blog</Link>
        {cmsParents.map(parent=>{const children=cmsNavigation.header.filter(item=>item.menuPlacement==='child'&&item.parentMenu===parent.path.slice(1));return children.length?<HoverDropdown key={parent.path} id={parent.path} label={parent.label} activeDropdown={activeDropdown} setActiveDropdown={setActiveDropdown}><Link to={parent.path} onClick={()=>setMenuOpen(false)}>Overview</Link>{children.map(item=><Link key={item.path} to={item.path} aria-current={pathname===item.path?'page':undefined} onClick={()=>setMenuOpen(false)}>{item.label}</Link>)}</HoverDropdown>:<Link key={parent.path} to={parent.path} aria-current={pathname===parent.path?'page':undefined} onClick={()=>setMenuOpen(false)}>{parent.label}</Link>})}
        {cmsDirect.map(item=><Link key={item.path} to={item.path} aria-current={pathname===item.path?"page":undefined} onClick={()=>setMenuOpen(false)}>{item.label}</Link>)}
      </nav>
      <div className="rs-header-actions">
        {!authenticated && !loading && <Link className="rs-login" to="/login">Log in</Link>}
        <Link className="rs-button rs-header-cta" onClick={()=>trackMarketing('cta_click',{location:'header'})} to={authenticated ? '/app' : signupUrl()}>{authenticated ? 'Go to workspace' : 'Start free'}</Link>
        <button ref={menu} className="rs-menu" type="button" aria-label={menuOpen ? 'Close website navigation' : 'Open website navigation'} aria-expanded={menuOpen} aria-controls="rs-navigation" onClick={() => {setMenuOpen(!menuOpen);if(menuOpen)setActiveDropdown(null)}}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none"><path d={menuOpen?'M6 6l12 12M6 18 18 6':'M4 6h16M4 12h16M4 18h16'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></button>
      </div>
    </div>
  </header>
}
