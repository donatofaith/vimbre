import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PublicFrame } from './PublicFrame'
import { ContactSection } from './ContactSection'
import { FAQ } from './PublicSections'
import { plans, workspaceAllowanceNote } from './landing-content'
import {useCampaignDisplay} from './use-black-friday'
import {blackDiscountable} from './black-friday-campaign'
import {discountable,discountedPrice,pounds} from './cyber-campaign'
import { signupUrl, trackMarketing } from './marketing-analytics'
import { SampleConversation } from './SampleConversation'
import { CaptureSourceLogo } from '../capture/CaptureSourceLogo'
import { homepageFaq } from './homepage-content'
import { HeroGlassLayout } from './HeroGlassStage'
import { HowItWorks } from './HowItWorks'
import './homepage.css'

const heroWords = ['conversations', 'chats', 'meetings', 'mails'] as const

function useHeroWord() {
  const [word, setWord] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setWord(current => (current + 1) % heroWords.length), 5000)
    return () => window.clearInterval(timer)
  }, [])
  return heroWords[word]
}

const WebsiteSupport = lazy(() => import('./WebsiteSupport').then(module => ({ default: module.WebsiteSupport })))

// Public built-in integrations. Notion, Yahoo Mail, Gmail and legacy Drive are not marketed as ready.
const marketingIntegrations = [
  { id: 'teams', name: 'Microsoft Teams' },
  { id: 'trello', name: 'Trello' },
  { id: 'slack', name: 'Slack' },
  { id: 'outlook', name: 'Outlook' },
  { id: 'github', name: 'GitHub' },
  { id: 'asana', name: 'Asana' },
] as const

function useHomepageEffects() {
  const page = useRef<HTMLDivElement>(null)
  const [showSticky, setShowSticky] = useState(false)
  const [supportReady, setSupportReady] = useState(false)
  useEffect(() => {
    const activate = () => setSupportReady(true)
    const events = ['pointerdown', 'keydown', 'scroll'] as const
    events.forEach(event => window.addEventListener(event, activate, { once: true, passive: true }))
    return () => events.forEach(event => window.removeEventListener(event, activate))
  }, [])
  useEffect(() => {
    const root = page.current
    if (!root || !('IntersectionObserver' in window)) return
    const hero = root.querySelector('.vh-hero')
    const heroObserver = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting && entry.boundingClientRect.bottom <= 64), { rootMargin: '-64px 0px 0px' })
    if (hero) heroObserver.observe(hero)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const targets = root.querySelectorAll<HTMLElement>([
      '#integrations .vh-eyebrow',
      '#product .vh-card', '#product .vh-beat',
      '#how-it-works > .vh-wrap h2', '.hiw-step-copy',
      '#product-demo .sample-head > *', '#product-demo .sample-panel',
      '.vh-founder-section [data-reveal]', '.vh-trust-links',
      '#pricing > .vh-wrap > h2', '#pricing .vh-pricing > article', '#pricing .vh-enterprise',
      '#questions h2', '#questions .rs-faq-list > details',
      '.vh-closing h2', '.vh-closing-actions', '#contact .contact-intro', '#contact .contact-card',
    ].join(','))
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return
        reveal.unobserve(entry.target)
        const element = entry.target as HTMLElement
        element.dataset.scrollReveal = 'entered'
      })
    }, { rootMargin: '0px 0px -96px' })

    // Leave any content already visible at hydration alone. Only arm future entrances.
    if (!reduced.matches) {
      targets.forEach(element => {
        if (element.getBoundingClientRect().top < window.innerHeight) return
        element.dataset.scrollReveal = 'waiting'
        reveal.observe(element)
      })
    }
    const resetReveal = () => {
      reveal.disconnect()
      targets.forEach(element => { delete element.dataset.scrollReveal })
    }
    const onMotionPreferenceChange = () => { if (reduced.matches) resetReveal() }
    reduced.addEventListener('change', onMotionPreferenceChange)
    return () => {
      resetReveal()
      heroObserver.disconnect()
      reduced.removeEventListener('change', onMotionPreferenceChange)
    }
  }, [])
  return { page, showSticky, supportReady }
}

export function LandingPage({ authenticated = false, loading = false }: { authenticated?: boolean; loading?: boolean }) {
  const { page, showSticky, supportReady } = useHomepageEffects()
  const heroWord = useHeroWord()
  const {selected:campaign}=useCampaignDisplay()
  const cyber=campaign==='cyber'
  const black=campaign==='black'
  const offer=cyber||black
  const signup = signupUrl()
  const start = authenticated ? '/app' : signup
  const startLabel = authenticated ? 'Go to workspace' : 'Start free'

  return <PublicFrame authenticated={authenticated} loading={loading} homepage>
    <div className="vh-home" ref={page}>
      <section className="vh-section vh-hero" aria-labelledby="hero-title">
        <HeroGlassLayout actions={<>
          <div className="vh-actions">
            <Link className="vh-button" to={start} onClick={() => trackMarketing('cta_click', { location: 'hero' })}>{startLabel}</Link>
            <a className="vh-button vh-ghost" href="#product-demo" onClick={() => trackMarketing('tour_start', {})}>Try it below</a>
          </div>
          {!authenticated && <p className="vh-note">No credit card required, start free</p>}
        </>}>
          <p className="vh-eyebrow">AI WORK MANAGEMENT</p>
          <h1 id="hero-title">Turn <span className="vh-hero-accent" key={heroWord}>{heroWord}</span> into tasks, decisions and Handovers.</h1>
          <p className="vh-hero-copy">Vimbre turns meetings, chats, emails into action items, tasks and decisions, so everyone knows what needs doing, why and who owns it.</p>
        </HeroGlassLayout>
      </section>

      <section className="vh-backed" aria-label="Backed by ElevenLabs">
        <div className="vh-wrap vh-backed-inner">
          <div className="vh-backed-glass">
            <p>Backed by</p>
            <span className="vh-backed-divider" aria-hidden="true" />
            <img src="https://11labs-nonprd-15f22c1d.s3.eu-west-3.amazonaws.com/0b9cd3e1-9fad-4a5b-b3a0-c96b0a1f1d2b/elevenlabs-logo-black.svg" alt="ElevenLabs" width="176" height="34" loading="lazy" />
          </div>
        </div>
      </section>

      <section id="integrations" className="vh-tools" aria-label="Works with the tools you already use">
        <div className="vh-wrap">
          <p className="vh-eyebrow">Works with the tools you already use</p>
          <div className="vh-integration-row" role="group" aria-label="Available built-in integrations">
            <div className="vh-integration-marquee">
              <div className="vh-integration-track">
                <div className="vh-integration-set">
                  {marketingIntegrations.map(({id,name})=><Link className="vh-integration-mark" to={authenticated?'/app/settings#connections':signup} key={id} title={name} aria-label={name+" integration"}><CaptureSourceLogo provider={id}/><span className="vh-integration-name">{name}</span></Link>)}
                </div>
                <div className="vh-integration-set vh-integration-set-copy" aria-hidden="true">
                  {marketingIntegrations.map(({id,name})=><span className="vh-integration-mark" key={id}><CaptureSourceLogo provider={id}/><span className="vh-integration-name">{name}</span></span>)}
                </div>
              </div>
            </div>
            <Link className="vh-integration-mcp" to={authenticated?'/app/capture?connect=mcp':signup}>MCP connector <span aria-hidden="true">↗︎</span></Link>
          </div>
        </div>
      </section>

      <section id="product" className="vh-section vh-panel" aria-labelledby="problem-title">
        <div className="vh-wrap">
          <div className="vh-three">
            {['Monday, 9am. “Why did we agree this price?” Nobody remembers.', 'Sarah goes on leave. Her handover is one rushed doc.', 'Dan resigns. Everything he knew leaves with him.'].map((story, i) => <div className="vh-card" key={story} data-reveal={i}><p>{story}</p></div>)}
          </div>
          <h2 id="problem-title" className="vh-beat">Every tool you use stores the task. None of them stores the reason.</h2>
          <div className="vh-comparison">
            <div className="vh-card" data-reveal={0}><h3>Without Vimbre</h3><ul><li>Where was that decision made?</li><li>Who agreed the new deadline?</li><li>What should Sarah finish first?</li></ul><p>Searching for answers.</p></div>
            <div className="vh-card" data-reveal={1}><h3>With Vimbre</h3><ul><li>Decision recorded with its reason</li><li>Owner and deadline set</li><li>Handover ready with priorities</li></ul><p>Context kept.</p></div>
          </div>
        </div>
      </section>

      <HowItWorks />

      <SampleConversation signup={start} />

      <section className="vh-section vh-founder-section" aria-labelledby="founder-story-title"><div className="vh-wrap">
        <div className="vh-founder-editorial">
          <figure className="vh-founder-portrait" data-reveal={0}>
            <img src="/product/favour-founder.webp" alt="Favour Dimola-Joshua, founder of Vimbre" width={640} height={850} loading="lazy" decoding="async" />
            <figcaption>Favour Dimola-Joshua<span>Founder</span></figcaption>
          </figure>
          <div className="vh-founder-message" data-reveal={1}>
            <p className="vh-eyebrow">Why Vimbre exists</p>
            <h2 id="founder-story-title">The reasoning behind work shouldn’t disappear.</h2>
            <blockquote>“A client once asked me when a decision was made and who agreed. I spent the evening digging through emails and chats. Vimbre exists so nobody has to do that again.”</blockquote>
          </div>
        </div>
        <div className="vh-trust-links" aria-label="Get started or try the demo">
          <div>
            <h3>Keep the work moving.</h3>
            <p>See how Vimbre turns the conversations your team already has into a clear next step.</p>
          </div>
          <div className="vh-trust-actions">
            <Link className="vh-button" to={start} onClick={() => trackMarketing('cta_click', { location: 'final' })}>{authenticated ? 'Open workspace' : 'Start free'} <span aria-hidden="true">→</span></Link>
            <a className="vh-button vh-ghost" href="#product-demo" onClick={() => trackMarketing('tour_start', {})}>Try the demo <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </div></section>

      <section id="pricing" className="vh-section vh-panel" aria-labelledby="pricing-title"><div className="vh-wrap">
        <h2 id="pricing-title">One monthly price per workspace.</h2>
        <p>{workspaceAllowanceNote}</p>
        <div className="vh-four vh-pricing">
          {plans.filter(plan => plan.amount !== null).map((plan, i) => <article className="vh-card" data-reveal={i % 3} data-popular={plan.name === 'Starter'} id={'plan-' + plan.name.toLowerCase()} key={plan.name}>
            {plan.name === 'Starter' && <span className="vh-chip">Most popular</span>}
            <h3>{plan.name}</h3>
            {offer&&plan.amount!==null&&(black?blackDiscountable(plan.name):discountable(plan.name))&&<span className="cyber-deal-badge">{black?'Black Friday':'Cyber Monday'} offer · 50% OFF</span>}
            <div className={offer&&plan.amount!==null&&(black?blackDiscountable(plan.name):discountable(plan.name))?'cyber-price-stack':''}>
              {cyber&&plan.amount!==null&&discountable(plan.name)&&<del className="cyber-price-old">{plan.price}/month</del>}
              <p className="vh-price"><strong>{offer&&plan.amount!==null&&(black?blackDiscountable(plan.name):discountable(plan.name))?pounds(discountedPrice(plan.amount)):plan.price}</strong><span>{cyber&&plan.amount!==null&&discountable(plan.name)?' first paid month':' / month'}</span></p>
            </div>
            {cyber&&plan.amount!==null&&discountable(plan.name)&&<p className="cyber-price-after">Then {plan.price}/month</p>}
            <p>{plan.size}</p>
            {plan.amount!==null&&plan.amount>0&&<p className="vh-note">14 days free · No card required</p>}
            <ul>{plan.items.map(item => <li key={item}>{item}</li>)}</ul>
            <Link className={'vh-button' + (plan.name === 'Starter' ? '' : ' vh-ghost')} to={authenticated ? '/app/billing?plan=' + plan.name.toLowerCase() : signupUrl('?plan=' + plan.name.toLowerCase())} onClick={() => trackMarketing('cta_click', { location: 'pricing' })}>{authenticated ? 'View plan' : plan.name === 'Free' ? 'Start free' : 'Start 14-day trial'}</Link>
          </article>)}
        </div>
        <div className="vh-enterprise" aria-label="Enterprise plans">
          <div>
            <h3>More than 250 people?</h3>
            <p>Let's find the right setup for your team.</p>
          </div>
          <a className="vh-button vh-ghost" href="mailto:hello@vimbre.com?subject=Vimbre%20Enterprise">Talk to our team <span aria-hidden="true">↗</span></a>
        </div>
      </div></section>

      <section id="questions" className="vh-section" aria-labelledby="faq-title"><div className="vh-wrap vh-faq"><h2 id="faq-title">Frequently asked questions</h2><FAQ entries={homepageFaq} /></div></section>
      <section className="vh-section vh-closing" aria-labelledby="closing-title"><div className="vh-wrap">
        <h2 id="closing-title">You’ll forget. Vimbre won’t.</h2>
        <div className="vh-closing-actions" data-reveal={1}>
          <Link className="vh-button" to={start} onClick={() => trackMarketing('cta_click', { location: 'final' })}>{startLabel}</Link>
          {!authenticated && <p className="vh-free-forever">Free plan, forever.</p>}
        </div>
      </div></section>
      <ContactSection />
      {showSticky && !authenticated && <div className="vh-sticky"><Link className="vh-button" to={signup} onClick={() => trackMarketing('cta_click', { location: 'sticky' })}>Start free</Link></div>}
      {supportReady && <Suspense fallback={null}><WebsiteSupport /></Suspense>}
    </div>
  </PublicFrame>
}
