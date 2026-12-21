import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {trackMarketing,signupUrl} from './marketing-analytics'
import './public-polish.css'
import {homeSections} from './public-navigation'
import { BrandLogo } from '../../components/ui/BrandLogo'
import {useCmsNavigation} from './use-cms-navigation'

const templateLinks = [
  { path: '/annual-leave-handover-template', label: 'Annual leave handover' },
  { path: '/handover-form-template', label: 'Handover form' },
  { path: '/meeting-minutes-template', label: 'Meeting minutes' },
  { path: '/project-handover-template', label: 'Project handover' },
  { path: '/work-handover-template', label: 'Work handover' },
] as const

function HoverDropdown({id,label,children,overviewPath,activeDropdown,setActiveDropdown}:{id:string;label:string;children:ReactNode;overviewPath?:string;activeDropdown:string|null;setActiveDropdown:(id:string|null)=>void}){
  const navigate=useNavigate()
  const open=activeDropdown===id
  return <details className="rs-nav-dropdown" open={open} onMouseEnter={()=>setActiveDropdown(id)} onMouseLeave={()=>setActiveDropdown(null)} onFocus={()=>setActiveDropdown(id)} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setActiveDropdown(null)}}>
    <summary aria-expanded={open} onClick={event=>{event.preventDefault();if(overviewPath){setActiveDropdown(null);navigate(overviewPath)}else setActiveDropdown(open?null:id)}}>{label}</summary>
    <div className="rs-nav-submenu">{children}</div>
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
      if (event.key === 'Escape' && menuOpen) { setMenuOpen(false); menu.current?.focus() }
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [menuOpen])
  return <header className={`rs-header${scrolled ? ' rs-header-scrolled' : ''}`}>
    <div className="rs-container rs-header-inner">
      <Link className="rs-brand" to="/" aria-label="Vimbre home"><BrandLogo /></Link>
      <nav id="rs-navigation" className={`rs-nav${menuOpen ? ' rs-nav-open' : ''}`} aria-label="Public">
        {[['Product', homeSections.product], ['How it works', homeSections.howItWorks], ['Pricing', homeSections.pricing], ['Integrations', homeSections.integrations]].map(([label, href]) => <Link key={label} to={href} onClick={() => setMenuOpen(false)}>{label}</Link>)}
        <HoverDropdown id="marketplace" label="Marketplace" overviewPath="/tools" activeDropdown={activeDropdown} setActiveDropdown={setActiveDropdown}>
          <Link to="/tools/security-sentinel" onClick={() => setMenuOpen(false)}>Security Sentinel</Link>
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
        <button ref={menu} className="rs-menu" type="button" aria-label={menuOpen ? 'Close website navigation' : 'Open website navigation'} aria-expanded={menuOpen} aria-controls="rs-navigation" onClick={() => setMenuOpen(!menuOpen)}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none"><path d={menuOpen?'M6 6l12 12M6 18 18 6':'M4 6h16M4 12h16M4 18h16'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></button>
      </div>
    </div>
  </header>
}
