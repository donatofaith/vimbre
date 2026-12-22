import {PeopleProvider,usePeople} from '../../features/people/PeopleProvider'
import {ProfileEditor} from '../../features/people/ProfileEditor'
import {MemberAvatar} from '../../features/people/MemberAvatar'
import {WorkspaceThemeToggle} from '../../features/appearance/WorkspaceTheme'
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
import {sidebarIcons} from '../sidebar-icons'
import { useAuth } from '../../features/auth/AuthProvider'
import { supabase } from '../../lib/supabase'
import './workspace.css'
import './workspace-refinement.css'
import './workspace-product.css'
import { ChatProvider, ChatLauncher } from '../../features/chat/ChatProvider'
import { useCompanyMemberCount } from '../../features/workspace/useTeamOverview'
import { isWorkspaceAdmin } from '../../features/marketplace/access'
import { marketplaceTools, getTool, workspaceToolPath } from '../../features/marketplace/registry'

export function AppLayout() {
  const {profile}=useAuth()
  return <BillingAccessProvider><PeopleProvider><ChatProvider><MyDaySummaryProvider key={profile?.id} owner={profile?.id??''}><WorkspaceLayout /></MyDaySummaryProvider></ChatProvider></PeopleProvider></BillingAccessProvider>
}

function WorkspaceLayout() {
  const { company, profile } = useAuth()
  const {me}=usePeople()
  const { pathname, search } = useLocation()
  const askingVimbre = pathname === '/app/chat' && new URLSearchParams(search).get('ask') === 'vimbre'
  const daySummary=useMyDaySummary(profile?.id??'',0,Boolean(profile));
  const leader = profile?.role === 'hr_admin' || profile?.role === 'manager'
  const workspaceAdmin = isWorkspaceAdmin(profile)
  const [marketplaceOpen, setMarketplaceOpen] = useState(() => pathname.startsWith('/app/marketplace/'))
  useEffect(() => { if (pathname.startsWith('/app/marketplace/')) setMarketplaceOpen(true) }, [pathname])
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

  const profileDialog = useRef<HTMLDialogElement>(null)
  const [profileOpen,setProfileOpen]=useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const sidebarRef=useRef<HTMLElement>(null)
  useEffect(()=>{
    if(!menuOpen)return
    const media=window.matchMedia('(max-width: 1024px)')
    if(!media.matches){setMenuOpen(false);return}
    const previous=document.body.style.overflow;document.body.style.overflow='hidden'
    const focusFrame=requestAnimationFrame(()=>sidebarRef.current?.querySelector<HTMLButtonElement>('.vw-menu')?.focus())
    function trap(event:KeyboardEvent){if(event.key!=='Tab')return;const nodes=Array.from(sidebarRef.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),summary')??[]).filter(el=>el.getClientRects().length&&(!el.closest('details:not([open])')||el===el.closest('details:not([open])')?.querySelector('summary'))&&getComputedStyle(el).visibility==='visible'&&el.tabIndex>=0);const first=nodes[0],last=nodes.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}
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

  const marketplaceTool = pathname.startsWith('/app/marketplace/') ? getTool(pathname.split('/').at(-1) ?? '') : undefined
  const pageName =
    askingVimbre ? 'Ask Vimbre AI' : marketplaceTool?.name ?? (active?.label === 'Handovers'
      ? 'Handovers'
      : pathname === '/app/chat' ? 'Chat' : active?.label ?? 'Workspace')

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

      {menuOpen&&<div className="vw-menu-backdrop" aria-hidden="true" onClick={()=>{setMenuOpen(false);requestAnimationFrame(()=>menuButton.current?.focus())}}/>}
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



        <nav
          id="workspace-navigation"
          className="vw-navigation"
          aria-label="Workspace"
        >
          {[
            { title: 'Work', paths: ['/app', '/app/capture', '/app/records', '/app/calendar', '/app/chat'] },
            { title: 'Continuity', paths: ['/app/handovers', '/app/my-cover-duties', '/app/role-record', '/app/decision-log'] },
            { title: 'Insights', paths: ['/app/chat?ask=vimbre', '/app/weekly-summary'] },
            ...(workspaceAdmin ? [{ title: 'Marketplace', paths: ['/app/marketplace'] }] : []),
            ...(leader ? [{ title: 'Manage', paths: ['/app/team-activity', '/app/team', '/app/knowledge-risks', '/app/integrations'] }] : []),
          ].map(group => (
            <div className={group.title === 'Marketplace' ? 'vw-manage-group vw-marketplace-group' : 'vw-manage-group'} key={group.title}>
              {group.title === 'Marketplace' ? (
                <div className="vw-marketplace-parent">
                  <NavLink to="/app/marketplace" onClick={() => setMenuOpen(false)} aria-current={pathname === '/app/marketplace' ? 'page' : undefined}>
                    <WorkspaceIcon name="store" />
                    <span>Marketplace</span>
                  </NavLink>
                  <details className="vw-marketplace-children" open={marketplaceOpen} onToggle={event => setMarketplaceOpen(event.currentTarget.open)}>
                    <summary aria-label="Show Marketplace tools" title="Show Marketplace tools" aria-expanded={marketplaceOpen}><WorkspaceIcon name="chevron-down" /></summary>
                    <div className="vw-marketplace-submenu">
                      {marketplaceTools.map(tool => <NavLink key={tool.slug} to={workspaceToolPath(tool.slug)} onClick={() => setMenuOpen(false)}>
                        <WorkspaceIcon name={tool.icon} />
                        <span>{tool.name}</span>
                      </NavLink>)}
                    </div>
                  </details>
                </div>
              ) : (
                <>
              <span className="vw-nav-heading">{group.title}</span>
              {group.paths.map(path => {
                if (path === '/app/chat?ask=vimbre') return (
                  <Link key={path} to={path} className={askingVimbre ? 'active' : undefined} aria-current={askingVimbre ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
                    <WorkspaceIcon name={sidebarIcons['/app/chat?ask=vimbre']} />
                    <span>Ask Vimbre AI</span>
                  </Link>
                )
                const item = items.find(entry => entry.path === path)
                if (!item) return null
                if (path === '/app/chat' && askingVimbre) return <Link key={path} to={path} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="chat" /><span>Chat</span></Link>
                return (
                  <NavLink key={path} to={path} end={'end' in item && item.end} onClick={() => setMenuOpen(false)}>
                    <WorkspaceIcon name={sidebarIcons[path as keyof typeof sidebarIcons]} />
                    <span>{item.label}</span>
                    {path === '/app' && daySummary.data?.task_counts && daySummary.data.task_counts.today + daySummary.data.task_counts.overdue > 0 && <span className="vw-task-count" aria-label="Today and overdue tasks">{daySummary.data.task_counts.today + daySummary.data.task_counts.overdue}</span>}
                  </NavLink>
                )
              })}
                </>
              )}
            </div>
          ))}
        </nav>

        <details className="vw-account-menu vw-sidebar-account">
 <summary aria-label="Account and support menu" title="Account and support">{me?<MemberAvatar member={me} size={32}/>:<span className="vw-avatar">{initials}</span>}<span className="vw-account-identity"><strong>{me?.full_name??profile?.full_name??'Your account'}</strong><small>{role} · {company?.name??'Your company'}</small></span><WorkspaceIcon name="chevron-down"/></summary>
 <div className="vw-account-menu-panel" onClick={e=>{if((e.target as HTMLElement).closest('a,button')){e.currentTarget.closest('details')?.removeAttribute('open');setMenuOpen(false);}}}>
 <button type="button" onClick={()=>{setProfileOpen(true);profileDialog.current?.showModal()}}><WorkspaceIcon name="user-round"/>My profile</button>
 <NavLink to="/app/settings"><WorkspaceIcon name="settings"/><span>Settings</span></NavLink>
 <NavLink to="/app/help"><WorkspaceIcon name="support"/><span>Help &amp; Support</span></NavLink>
 <Link to="/"><WorkspaceIcon name="globe"/><span>Back to website</span></Link>
 <button type="button" disabled={loggingOut} onClick={()=>void logout()}><WorkspaceIcon name="exit"/><span>{loggingOut?'Signing out…':'Sign out'}</span></button>
 </div></details>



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


<details className="vw-account-menu vw-header-account">
 <summary aria-label="Account and support menu" title="Account and support">{me?<MemberAvatar member={me} size={32}/>:<span className="vw-avatar">{initials}</span>}</summary>
 <div className="vw-account-menu-panel" onClick={e=>{if((e.target as HTMLElement).closest('a,button')){e.currentTarget.closest('details')?.removeAttribute('open');}}}>
 <button type="button" onClick={()=>{setProfileOpen(true);profileDialog.current?.showModal()}}><WorkspaceIcon name="user-round"/>My profile</button>
 <NavLink to="/app/settings"><WorkspaceIcon name="settings"/><span>Settings</span></NavLink>
 <NavLink to="/app/help"><WorkspaceIcon name="support"/><span>Help &amp; Support</span></NavLink>
 <Link to="/"><WorkspaceIcon name="globe"/><span>Back to website</span></Link>
 <button type="button" disabled={loggingOut} onClick={()=>void logout()}><WorkspaceIcon name="exit"/><span>{loggingOut?'Signing out…':'Sign out'}</span></button>
 </div></details>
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
      <dialog ref={profileDialog} className="vw-dialog member-profile-dialog" aria-labelledby="workspace-profile-heading" onClose={()=>setProfileOpen(false)}><div className="member-profile-heading"><h2 id="workspace-profile-heading">Your profile</h2><button className="button button-secondary" aria-label="Close profile" onClick={()=>profileDialog.current?.close()}>×</button></div>{profileOpen&&<ProfileEditor close={()=>profileDialog.current?.close()}/>}</dialog>
    </div>
  )
}



function CampaignWorkspaceOffer(){
 const {company,profile}=useAuth()
 const mayManageBilling=Boolean(profile&&(profile.role==='hr_admin'||company?.created_by===profile.id))
 if(!mayManageBilling)return null
 return decemberOfferActive()?<DecemberWorkspaceOffer/>:null
}

