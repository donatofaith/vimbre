import {CareersPage}from '../features/public/CareersPage'
import {publicPages,metaFor} from '../features/public/public-content'
import {WorkspaceThemeRoute} from '../features/appearance/WorkspaceTheme'
import {AnalyticsConsent} from '../features/analytics/AnalyticsConsent'
import { UIPreview } from '../components/ui/UIPreview'
import { MenuLifecycle } from '../components/ui/MenuLifecycle'
import { SpeedInsights } from '@vercel/speed-insights/react'
const PublicPage=lazy(()=>import('../features/public/PublicPage').then(module=>({default:module.PublicPage})))
const CmsPage=lazy(()=>import('../features/public/CmsPage').then(module=>({default:module.CmsPage})))
const RoleGuidePage = lazy(() => import('../features/records/RoleGuide').then(module => ({default:module.RoleGuidePage})))
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { AppLayout } from './layouts/AppLayout'
import { FeaturePage } from '../components/ui/FeaturePage'
import { AuthPage, AuthCallback, SignupSuccess, VerifyEmail } from '../features/auth/AuthPage'
import { RequireAuth, useAuth } from '../features/auth/AuthProvider'
import { CompanySettings } from '../features/team/CompanySettings'
import {BillingSettings} from '../features/billing/BillingSettings'
import { BlogRoute } from '../features/public/BlogPage'
import { HomePage } from '../features/public/HomePage'
import { HelpPage } from '../features/support/HelpPage'
import {AnnouncementsPage} from '../features/notifications/AnnouncementsPage'
import { isWorkspaceAdmin } from '../features/marketplace/access'

const SharedHandoverPage = lazy(() => import('../features/handovers/HandoversPage').then(module => ({default:module.SharedHandoverPage})))
const WeeklySummaryPage = lazy(() => import('../features/my-day/WeeklySummaryPage').then(module => ({default:module.WeeklySummaryPage})))
const IntegrationsPage = lazy(() => import('../features/workspace/IntegrationsPage').then(module => ({default:module.IntegrationsPage})))
const KnowledgeRisksPage = lazy(() => import('../features/workspace/KnowledgeRisksPage').then(module => ({default:module.KnowledgeRisksPage})))
const DecisionLogPage = lazy(() => import('../features/records/DecisionLogPage').then(module => ({default:module.DecisionLogPage})))
const WorkspaceRecordsPage = lazy(() => import('../features/workspace/WorkspaceRecordsPage').then(module => ({default:module.WorkspaceRecordsPage})))
const WorkspaceCalendar = lazy(() => import('../features/my-day/WorkspaceCalendar').then(module => ({default:module.WorkspaceCalendar})))
const CoverPage = lazy(() => import('../features/my-day/HandoversPage').then(module => ({default:module.CoverPage})))
const HandoverDraftPage = lazy(() => import('../features/ai/HandoverDraftPage').then(module => ({ default: module.HandoverDraftPage })))

const LegalPage = lazy(() => import('../features/public/LegalPage').then(module => ({ default: module.LegalPage })))

const ChatPage = lazy(() => import('../features/chat/ChatPage').then(module => ({ default: module.ChatPage })))
const MarketplacePage = lazy(() => import('../features/marketplace/MarketplacePage').then(module => ({ default: module.MarketplacePage })))
const SecuritySentinelPage = lazy(() => import('../features/marketplace/MarketplacePage').then(module => ({ default: module.SecuritySentinelPage })))
const PublicMarketplacePage = lazy(() => import('../features/public/PublicMarketplacePage').then(module => ({ default: module.PublicMarketplacePage })))

const WorkspacePage = lazy(() =>
  import('../features/workspace/WorkspacePage').then(module => ({
    default: module.WorkspacePage,
  })),
)

const CapturePage = lazy(() =>
  import('../features/capture/CapturePage').then(module => ({
    default: module.CapturePage,
  })),
)

const TeamActivityPage = lazy(() =>
  import('../features/workspace/TeamActivityPage').then(module => ({
    default: module.TeamActivityPage,
  })),
)

const RoleRecordPage = lazy(() =>
  import('../features/records/RoleRecordPage').then(module => ({
    default: module.RoleRecordPage,
  })),
)

const TeamPage = lazy(() =>
  import('../features/team/TeamPage').then(module => ({
    default: module.TeamPage,
  })),
)

const DepartmentsPage = lazy(() =>
  import('../features/team/DepartmentsPage').then(module => ({
    default: module.DepartmentsPage,
  })),
)

const JoinPage = lazy(() =>
  import('../features/auth/JoinPage').then(module => ({
    default: module.JoinPage,
  })),
)

function LegacyPublicToolRedirect() {
  const { slug = '' } = useParams()
  return <Navigate replace to={`/marketplace/${slug}`} />
}

function RequireWorkspaceAdmin() {
  const { profile, loading } = useAuth()
  if (loading) return <main className="standalone" role="status">Checking workspace access…</main>
  const isAdmin = isWorkspaceAdmin(profile)
  return isAdmin ? <Outlet /> : <Navigate to="/app" replace />
}

function PageFocus() {
  const { pathname } = useLocation()

  useEffect(() => {
    const focus = () => {
      const heading = document.querySelector('h1')

      if (!heading || heading.getClientRects().length === 0) {
        return false
      }

      document.title =
        pathname==='/'||publicPages[pathname]||['/tour','/login','/signup'].includes(pathname)?metaFor(pathname).title:`${heading.textContent} | Vimbre`

      if(pathname==='/'||publicPages[pathname]||['/tour','/login','/signup'].includes(pathname)){const meta=metaFor(pathname);for(const selector of ['meta[name=description]','meta[property="og:description"]','meta[name="twitter:description"]'])document.querySelector(selector)?.setAttribute('content',meta.description);document.querySelector('link[rel=canonical]')?.setAttribute('href','https://vimbre.com'+(pathname==='/'?'/':pathname));for(const selector of ['meta[property="og:title"]','meta[name="twitter:title"]'])document.querySelector(selector)?.setAttribute('content',meta.title);document.querySelector('meta[property="og:url"]')?.setAttribute('content','https://vimbre.com'+pathname)}
      window.dispatchEvent(new Event('vimbre:ready'))
      heading.focus({ preventScroll: true })
      return true
    }

    if (focus()) return

    const observer = new MutationObserver(() => {
      if (focus()) observer.disconnect()
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    })

    return () => observer.disconnect()
  }, [pathname])

  return null
}

function AnchorScroll() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    let id: string
    try { id = decodeURIComponent(hash.slice(1)) } catch { return }
    const scroll = () => {
      const target = document.getElementById(id)
      if (!target) return false
      target.scrollIntoView({ block: 'start' })
      return true
    }
    if (scroll()) return
    const observer = new MutationObserver(() => { if (scroll()) observer.disconnect() })
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [pathname, hash])
  return null
}

function OAuthFailureNotice() {
  const [message] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    if (!params.has('error')) return ''
    return params.get('error_code') === 'bad_oauth_state'
      ? 'Sign-in expired before it finished. Start again with Google or Yahoo.'
      : 'Sign-in could not be completed. Start again with Google or Yahoo.'
  })
  const [signupInProgress] = useState(() => {
    try {
      return Boolean(sessionStorage.getItem('vimbre:oauth-signup'))
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (!message) return
    const params = new URLSearchParams(window.location.search)
    params.delete('error')
    params.delete('error_code')
    params.delete('error_description')
    const query = params.toString()
    const cleanUrl = window.location.pathname + (query ? `?${query}` : '') + window.location.hash
    window.history.replaceState(window.history.state, '', cleanUrl)
  }, [message])

  if (!message) return null
  return (
    <aside className="auth-oauth-error" role="alert">
      <p>{message}</p>
      <Link to={signupInProgress ? '/signup' : '/login'}>Try again</Link>
    </aside>
  )
}

export function App() {
  return (
    <>
      <WorkspaceThemeRoute />
      <PageFocus />
      <MenuLifecycle />
      <AnchorScroll />
      <AnalyticsConsent />
      <OAuthFailureNotice />
      <SpeedInsights />

      <Suspense
        fallback={
          <main className="standalone" role="status">
            Loading page…
          </main>
        }
      >
        <Routes>
      <Route path="/role-guide" element={<RoleGuidePage/>}/>
      <Route path="/handover-share" element={<SharedHandoverPage/>}/>
          <Route path="/" element={<HomePage />} />
          <Route path="/tools" element={<Navigate replace to="/marketplace" />} />
          <Route path="/tools/:slug" element={<LegacyPublicToolRedirect />} />
          <Route path="/marketplace" element={<PublicMarketplacePage />} />
          <Route path="/marketplace/:slug" element={<PublicMarketplacePage />} />
          <Route path="/tour" element={<Navigate replace to="/#product-demo"/>}/><Route path="/pricing" element={<Navigate replace to="/#pricing"/>}/>{Object.keys(publicPages).map(path=><Route key={path} path={path} element={<PublicPage/>}/>)}
          <Route path="/cyber-monday" element={<Navigate replace to="/#pricing"/>}/>
          <Route path="/careers" element={<CareersPage/>}/><Route path="/blog" element={<BlogRoute/>}/>
          <Route path="/blog/:slug" element={<BlogRoute/>}/>
          <Route path="/privacy" element={<LegalPage page="privacy" />} />
          <Route path="/terms" element={<LegalPage page="terms" />} />
          <Route path="/competition-terms" element={<LegalPage page="competition" />} />
          <Route path="/contact" element={<Navigate to="/#contact" replace />} />
          <Route
            path="/login"
            element={<AuthPage key="login" mode="login" />}
          />
          <Route
            path="/signup"
            element={<AuthPage key="signup" mode="signup" />}
          />
          <Route
            path="/forgot"
            element={<AuthPage key="forgot" mode="forgot" />}
          />
          <Route
            path="/reset-password"
            element={<AuthPage key="reset" mode="reset" />}
          />
          <Route path="/join" element={<JoinPage />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/signup/success" element={<SignupSuccess />} />
          <Route path="/auth/callback" element={<AuthCallback />} />

          <Route element={<RequireAuth />}>
            <Route path="/app" element={<AppLayout />}>
              <Route index element={<WorkspacePage />} />
              {import.meta.env.DEV && <Route path="ui" element={<UIPreview />} />}
              <Route path="weekly-summary" element={<WeeklySummaryPage />} />
              <Route path="calendar" element={<WorkspaceCalendar />} />
              <Route path="chat" element={<ChatPage />} />
              <Route path="capture" element={<CapturePage />} />
              <Route path="records" element={<WorkspaceRecordsPage />} />
              <Route path="records/:recordId" element={<WorkspaceRecordsPage />} />
              <Route path="decision-log" element={<DecisionLogPage />} />
              <Route path="integrations" element={<IntegrationsPage />} />
              <Route element={<RequireWorkspaceAdmin />}>
                <Route path="marketplace" element={<MarketplacePage />} />
                <Route path="marketplace/:slug" element={<SecuritySentinelPage />} />
                <Route path="tools/security-sentinel" element={<Navigate replace to="/app/marketplace/security-sentinel" />} />
              </Route>
              <Route path="knowledge-risks" element={<KnowledgeRisksPage />} />
              <Route path="role-record" element={<RoleRecordPage />} />

              <Route
                path="handovers/*"
                element={
                  <HandoverDraftPage />
                }
              />

              <Route
                path="my-cover-duties/*"
                element={
                  <CoverPage />
                }
              />

              <Route path="team" element={<TeamPage />} />
              <Route
                path="team-activity"
                element={<TeamActivityPage />}
              />
              <Route
                path="departments"
                element={<DepartmentsPage />}
              />
              <Route path="settings" element={<CompanySettings />} />
              <Route path="billing" element={<BillingSettings />} />
              <Route path="help" element={<HelpPage />} />
              <Route path="updates" element={<AnnouncementsPage />} />
              <Route path="my-day" element={<Navigate replace to="/app/updates" />} />

              <Route
                path="*"
                element={
                  <FeaturePage
                    title="Page not found"
                    description="This workspace page does not exist."
                    embedded
                    notFound
                  />
                }
              />
            </Route>
          </Route>

          <Route path="/:cmsSlug" element={<CmsPage/>}/>
          <Route path="*" element={<main className="standalone"><h1>Page not found</h1><Link to="/">Go to the homepage</Link></main>}/>
        </Routes>
      </Suspense>
    </>
  )
}
