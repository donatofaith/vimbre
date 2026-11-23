import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {trackMarketing,signupUrl} from './marketing-analytics'
import {useCampaignDisplay} from './use-black-friday'
import './public-polish.css'
import {homeSections} from './public-navigation'
import { BrandLogo } from '../../components/ui/BrandLogo'
import {useCmsNavigation} from './use-cms-navigation'

export function LandingHeader({ authenticated = false, loading = false }: { authenticated?: boolean; loading?: boolean }) {
  const {pathname}=useLocation()
  const {selected,blackPreview,cyber}=useCampaignDisplay()
  const preview=selected==='black'&&blackPreview?'?black_friday_preview=1':cyber.preview?'?cyber_preview=1':''
  const cmsNavigation=useCmsNavigation()
  const [menuOpen, setMenuOpen] = useState(false)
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
        <Link to="/blog" aria-current={pathname.startsWith('/blog')?'page':undefined} onClick={()=>setMenuOpen(false)}>Blog</Link>
        {cmsNavigation.header.map(item=><Link key={item.path} to={item.path} aria-current={pathname===item.path?"page":undefined} onClick={()=>setMenuOpen(false)}>{item.label}</Link>)}
      </nav>
      <div className="rs-header-actions">
        <Link className="rs-blog-shortcut" to="/blog" aria-label="Vimbre Blog" aria-current={pathname.startsWith('/blog')?'page':undefined}>Blog</Link>
        {!authenticated && !loading && <Link className="rs-login" to={preview?"/login"+preview:"/login"}>Log in</Link>}
        <Link className="rs-button rs-header-cta" onClick={()=>trackMarketing('cta_click',{location:'header'})} to={authenticated ? (preview?'/app'+preview:'/app') : signupUrl()}>{authenticated ? 'Go to workspace' : 'Start free'}</Link>
        <button ref={menu} className="rs-menu" type="button" aria-label={menuOpen ? 'Close website navigation' : 'Open website navigation'} aria-expanded={menuOpen} aria-controls="rs-navigation" onClick={() => setMenuOpen(!menuOpen)}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none"><path d={menuOpen?'M6 6l12 12M6 18 18 6':'M4 6h16M4 12h16M4 18h16'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></button>
      </div>
    </div>
  </header>
}
