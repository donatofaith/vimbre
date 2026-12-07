import {socialProfiles} from './landing-content'
import {homeSections} from './public-navigation'
import {useEffect,useRef} from 'react'
import type {ReactNode} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {LandingHeader} from './LandingHeader'
import {useCmsNavigation} from './use-cms-navigation'
import {CyberBanner} from './CyberBanner'
import {BlackFridayBanner} from './BlackFridayOffer'
import {DecemberBanner} from './DecemberOffer'
import {decemberOfferActive} from './december-offer'
import {useCampaignDisplay} from './use-black-friday'
import './cyber-monday.css'
import {CookieSettingsLink} from '../analytics/AnalyticsConsent'
import './landing.css'
import './public-pages.css'
export function PublicFrame({children,authenticated=false,loading=false,homepage=false}:{children:ReactNode;authenticated?:boolean;loading?:boolean;homepage?:boolean}){
  const main = useRef<HTMLElement>(null)
  const {pathname} = useLocation()
  const {selected}=useCampaignDisplay()
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!main.current || !('IntersectionObserver' in window) || media.matches) return
    const cards = '.public-link-grid > a, .public-integrations > article, .rs-pricing > article, .public-page-sections > section'
    const animations: Animation[] = []
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        const items = Array.from(entry.target.parentElement?.children ?? [])
        const index = items.indexOf(entry.target)
        if (!media.matches) animations.push(entry.target.animate(
          [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 400, easing: 'ease-out', delay: Math.max(0, index % 4) * 60, fill: 'backwards' },
        ))
      }
    }, { threshold: 0.15 })
    const stop = () => { for (const animation of animations) animation.cancel() }
    media.addEventListener('change', stop)
    main.current.querySelectorAll(cards).forEach(card => observer.observe(card))
    return () => { observer.disconnect(); stop(); media.removeEventListener('change', stop) }
  }, [pathname])
  return <div className={homepage ? "rs-site rs-homepage" : "rs-site"} data-theme="light"><a className="skip-link" href="#rs-main">Skip to content</a>{decemberOfferActive()?<DecemberBanner/>:selected==='black'?<BlackFridayBanner/>:<CyberBanner/>}<LandingHeader authenticated={authenticated} loading={loading}/><main id="rs-main" ref={main}>{children}</main><PublicFooter/></div>
}

const footerGroups = [
  { label: 'Explore', links: [['Product', homeSections.product], ['How it works', homeSections.howItWorks], ['Pricing', homeSections.pricing], ['FAQ', '/faq'], ['Integrations', homeSections.integrations]] },
  { label: 'Vimbre for', links: [['Individuals', '/for-individuals'], ['Founders', '/for-founders'], ['Companies', '/for-companies'], ['Handover', '/use-cases/handover'], ['Decision records', '/use-cases/decisions'], ['Workday planner', '/use-cases/workday-planner']] },
  { label: 'Company', links: [['About', '/about'], ['Blog', '/blog'], ['Careers', '/careers'], ['Contact', '/#contact']] },
]

export function PublicFooter() {
  const cmsNavigation=useCmsNavigation()
  return <footer className="rs-footer marketing-footer">
    <div className="rs-container">
      <div className="rs-footer-top">
        <div className="public-footer-identity">
        <Link className="rs-footer-brand" to="/" aria-label="Vimbre home">
          <img src="/vimbre-lockup-compact-light.svg" width={115} height={36} alt="Vimbre logo" decoding="async"/>
        </Link>
        <p className="public-footer-tagline">Conversations become work</p>
        </div>
        <nav className="public-footer-links" aria-label="Footer">
          {footerGroups.map(group => <div className="public-footer-group" key={group.label}>
            <h2>{group.label}</h2>
            <ul aria-label={group.label}>
            {group.links.map(([label, to]) => <li key={to}><Link to={to}>{label}</Link></li>)}
            </ul>
          </div>)}
          {cmsNavigation.footer.length>0&&<div className="public-footer-group"><h2>Pages</h2><ul>{cmsNavigation.footer.map(item=><li key={item.path}><Link to={item.path}>{item.label}</Link></li>)}</ul></div>}
        </nav>
      </div>
      <div className="public-footer-bottom">
        <div className="public-footer-credit">
          <p>© 2026 Genade Global Service Limited.</p>
          <nav className="public-footer-socials" aria-label="Vimbre on social media">
            {socialProfiles.map(({label, url, icon}) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={`Vimbre on ${label}`} title={label}>
              <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d={icon}/></svg>
            </a>)}
          </nav>
        </div>
        <nav aria-label="Legal and privacy">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <CookieSettingsLink/>
        </nav>
      </div>
    </div>
  </footer>
}
