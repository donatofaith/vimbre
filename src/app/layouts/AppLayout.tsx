import {PeopleProvider,usePeople} from '../../features/people/PeopleProvider'
import {ProfileButton} from '../../features/people/ProfileEditor'
import {MemberAvatar} from '../../features/people/MemberAvatar'
import {WorkspaceThemeToggle} from '../../features/appearance/WorkspaceTheme'
import {useCompanyLogo} from '../../features/team/CompanyLogo'
import {BillingAccessProvider} from '../../features/billing/BillingAccess'
import {DecemberWorkspaceOffer} from '../../features/public/DecemberOffer'
import {decemberOfferActive} from '../../features/public/december-offer'
import {offlineQueue} from '../../features/my-day/offline'
import {useMyDaySummary,MyDaySummaryProvider} from '../../features/workspace/useMyDaySummary'
import { useEffect, useRef, useState } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
} from 'react-router-dom'
import { AIAllowanceNotice } from '../../features/ai/AIAllowanceNotice'
import { Notifications } from '../../features/notifications/Notifications'
import { BrandLogo } from '../../components/ui/BrandLogo'
import { roleLabel } from '../../features/team/team-utils'
import { navigation } from '../navigation'
import { WorkspaceIcon } from '../../components/ui/WorkspaceIcon'
import { useAuth } from '../../features/auth/AuthProvider'
import { supabase } from '../../lib/supabase'
import './workspace.css'
import './workspace-refinement.css'
import './workspace-product.css'
import { ChatProvider, ChatLauncher } from '../../features/chat/ChatProvider'
import { useCompanyMemberCount } from '../../features/workspace/useTeamOverview'

const icons: Record<string, string> = {
  '/app': 'home',
  '/app/capture': 'capture',
  '/app/records': 'projects',
  '/app/chat': 'chat',
  '/app/help': 'support',
  '/app/weekly-summary': 'calendar',
  '/app/calendar': 'calendar',
  '/app/role-record': 'record',
  '/app/decision-log': 'record',
  '/app/handovers': 'handover',
  '/app/my-cover-duties': 'cover',
  '/app/team-activity': 'check',
  '/app/team': 'people',
  '/app/integrations': 'projects',
  '/app/knowledge-risks': 'record',
  '/app/departments': 'departments',
}

export function AppLayout() {
  const {profile}=useAuth()
  return <BillingAccessProvider><PeopleProvider><ChatProvider><MyDaySummaryProvider key={profile?.id} owner={profile?.id??''}><WorkspaceLayout /></MyDaySummaryProvider></ChatProvider></PeopleProvider></BillingAccessProvider>
}

function WorkspaceLayout() {
  const { company, profile } = useAuth()
  const {me}=usePeople()
  const companyLogo=useCompanyLogo(company?.logo_path)
  const { pathname, search } = useLocation()
  const askingVimbre = pathname === '/app/chat' && new URLSearchParams(search).get('ask') === 'vimbre'
  const daySummary=useMyDaySummary(profile?.id??'',0,Boolean(profile));
  const leader = profile?.role === 'hr_admin' || profile?.role === 'manager'
  const memberCount = useCompanyMemberCount(profile?.id ?? '', leader)

  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('vimbre:sidebar-collapsed') === 'true' } catch { return false }
  })
  function toggleSidebar() {
    const next = !sidebarCollapsed
    setSidebarCollapsed(next)
    try { localStorage.setItem('vimbre:sidebar-collapsed', String(next)) } catch { /* Storage may be unavailable. */ }
  }
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  const menuButton = useRef<HTMLButtonElement>(null)
  const sidebarRef=useRef<HTMLElement>(null)
  useEffect(()=>{
    if(!menuOpen)return
    const media=window.matchMedia('(max-width: 1024px)')
    if(!media.matches){setMenuOpen(false);return}
    const previous=document.body.style.overflow;document.body.style.overflow='hidden'
    const focusFrame=requestAnimationFrame(()=>sidebarRef.current?.querySelector<HTMLButtonElement>('.vw-menu')?.focus())
    function trap(event:KeyboardEvent){if(event.key!=='Tab')return;const nodes=Array.from(sidebarRef.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled)')??[]).filter(el=>el.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}
    const resize=()=>{if(!media.matches)setMenuOpen(false)}
    document.addEventListener('keydown',trap);media.addEventListener('change',resize)
    return()=>{cancelAnimationFrame(focusFrame);document.body.style.overflow=previous;document.removeEventListener('keydown',trap);media.removeEventListener('change',resize)}
  },[menuOpen])

  const initials =
    profile?.full_name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(word => word[0])
      .join('')
      .toUpperCase() || 'Y'

  const role = company?.workspace_type === 'individual' || company?.workspace_type === 'sole_founder' ? 'Admin' : roleLabel(profile?.role ?? 'employee', company?.created_by === profile?.id)

  const items = navigation.filter(
    item =>
      item.path !== '/app/settings' && item.path !== '/app/help' &&
      (item.path !== '/app/team-activity' || memberCount !== null && memberCount >= 2) &&
      (!('leaders' in item) || profile?.role !== 'employee'),
  )

  const active = navigation.find(item => pathname === item.path || ['/app/handovers','/app/records'].includes(item.path) && pathname.startsWith(item.path+'/'))

  const pageName =
    askingVimbre ? 'Ask Vimbre AI' : active?.label === 'Handovers'
      ? 'Handovers'
      : pathname === '/app/chat' ? 'Chat' : active?.label ?? 'Workspace'

  useEffect(() => {
    if (!menuOpen) return

    function close(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        requestAnimationFrame(()=>menuButton.current?.focus())
      }
    }

    document.addEventListener('keydown', close)

    return () => document.removeEventListener('keydown', close)
  }, [menuOpen])

  async function logout() {
    if (loggingOut) return
    if(offlineQueue().length&&!window.confirm("Offline changes have not synced. Sign out and remove them from this device?"))return

    setLoggingOut(true)
    setLogoutError('')

    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } catch {
      setLogoutError('Could not sign out. Please retry.')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="app-shell vw-shell" data-sidebar-collapsed={sidebarCollapsed} data-chat={pathname==='/app/chat'}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <aside ref={sidebarRef} role={menuOpen?'dialog':undefined} aria-modal={menuOpen?true:undefined} aria-label={menuOpen?'Workspace menu':undefined} className="vw-sidebar" id="workspace-sidebar" data-open={menuOpen}>
        <div className="vw-sidebar-top">
          <Link
            className="vw-brand"
            to="/"
            aria-label="Vimbre home"
          >
            <span className="vw-brand-surface"><BrandLogo /></span>
          </Link>

          <button
            className="vw-menu"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="workspace-navigation"
            onClick={() => {setMenuOpen(false);requestAnimationFrame(()=>menuButton.current?.focus())}}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">{menuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}</svg>
            <span>{menuOpen ? 'Close menu' : 'Menu'}</span>
          </button>
        </div>

        <p className="vw-company">
          {companyLogo&&<img className="vw-company-logo" src={companyLogo} alt="" width={28} height={28}/>} {company?.name ?? 'Your company'}
        </p>

        <nav
          id="workspace-navigation"
          className="vw-navigation"
          aria-label="Workspace"
        >
          {[
            { title: 'Work', paths: ['/app', '/app/capture', '/app/records', '/app/calendar', '/app/chat'] },
            { title: 'Continuity', paths: ['/app/handovers', '/app/my-cover-duties', '/app/role-record', '/app/decision-log'] },
            { title: 'Insights', paths: ['/app/chat?ask=vimbre', '/app/weekly-summary'] },
            ...(leader ? [{ title: 'Manage', paths: ['/app/team-activity', '/app/team', '/app/knowledge-risks', '/app/integrations'] }] : []),
          ].map(group => (
            <div className="vw-manage-group" key={group.title}>
              <span className="vw-nav-heading">{group.title}</span>
              {group.paths.map(path => {
                if (path === '/app/chat?ask=vimbre') return (
                  <Link key={path} to={path} className={askingVimbre ? 'active' : undefined} aria-current={askingVimbre ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" /></svg>
                    <span>Ask Vimbre AI</span>
                  </Link>
                )
                const item = items.find(entry => entry.path === path)
                if (!item) return null
                if (path === '/app/chat' && askingVimbre) return <Link key={path} to={path} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="chat" /><span>Chat</span></Link>
                return (
                  <NavLink key={path} to={path} end={'end' in item && item.end} onClick={() => setMenuOpen(false)}>
                    <WorkspaceIcon name={icons[path]} />
                    <span>{item.label}</span>
                    {path === '/app' && daySummary.data?.task_counts && daySummary.data.task_counts.today + daySummary.data.task_counts.overdue > 0 && <span className="vw-task-count" aria-label="Today and overdue tasks">{daySummary.data.task_counts.today + daySummary.data.task_counts.overdue}</span>}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="vw-utilities">
          <NavLink
            to="/app/settings"
            onClick={() => setMenuOpen(false)}
          >
            <WorkspaceIcon name="settings" />
            <span>Settings</span>
          </NavLink>

          <NavLink to="/app/help" onClick={()=>setMenuOpen(false)}>
            <WorkspaceIcon name="support" />
            <span>Help &amp; Support</span>
          </NavLink>

          <Link to="/" onClick={()=>setMenuOpen(false)}>
            <WorkspaceIcon name="home" />
            <span>Back to website</span>
          </Link>

          <button
            type="button"
            disabled={loggingOut}
            onClick={() => {
              void logout()
            }}
          >
            <WorkspaceIcon name="exit" />
            <span>{loggingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </div>

        <div className="vw-account">
          {me?<MemberAvatar member={me}/>:<span className="vw-avatar">{initials}</span>}
          <div>
            <strong>{me?.full_name??profile?.full_name??'Your account'}</strong>
            <span>{role}</span>
          </div>
        </div>
      </aside>

      <div className="vw-workspace" data-clarity-mask="true" inert={menuOpen}>
        <header className="vw-topbar">
          <button ref={menuButton} type="button" className="vw-mobile-menu" aria-label="Open workspace menu" aria-expanded={menuOpen} aria-controls="workspace-sidebar" onClick={()=>setMenuOpen(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
          </button>
          <Link className="vw-mobile-brand" to="/" aria-label="Vimbre home"><BrandLogo variant="symbol" decorative/></Link>
          <button type="button" className="vw-collapse-sidebar" onClick={toggleSidebar} aria-expanded={!sidebarCollapsed} aria-controls="workspace-sidebar" aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <WorkspaceIcon name="sidebar" />
            <span>{sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}</span>
          </button>
          <div className="vw-breadcrumb">
            <span className="vw-breadcrumb-company">{company?.name}</span>
            <span className="vw-breadcrumb-separator" aria-hidden="true">/</span>
            <strong className="sr-only">{pageName}</strong>
          </div>

          <div className="vw-topbar-actions">
            <NavLink to="/app/weekly-summary?tab=stars" className="chat-launcher stars-launcher" aria-label="Stars" title="Stars"><WorkspaceIcon name="star" /></NavLink>
            <ChatLauncher />
            <Notifications />
            <WorkspaceThemeToggle />


            <ProfileButton />
          </div>
        </header>

        <main id="main" className="vw-content">
          {logoutError && (
            <p className="notice" role="alert">
              {logoutError}
            </p>
          )}
          <CampaignWorkspaceOffer />
          <AIAllowanceNotice />
          <Outlet />
        </main>
      </div>


    </div>
  )
}



function CampaignWorkspaceOffer(){
 const {company,profile}=useAuth()
 const mayManageBilling=Boolean(profile&&(profile.role==='hr_admin'||company?.created_by===profile.id))
 if(!mayManageBilling)return null
 return decemberOfferActive()?<DecemberWorkspaceOffer/>:null
}

