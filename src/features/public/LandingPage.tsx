import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PublicFrame } from './PublicFrame'
import { ContactSection } from './ContactSection'
import { FAQ } from './PublicSections'
import { plans, workspaceAllowanceNote } from './landing-content'
import { signupUrl, trackMarketing } from './marketing-analytics'
import { SampleConversation } from './SampleConversation'
import { CaptureSourceLogo } from '../capture/CaptureSourceLogo'
import { continuityDefinition, homepageFaq } from './homepage-content'
import './homepage.css'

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

const frames = [
  { src: '/product/home-capture.webp', alt: 'Capture with Ada, Ben and Maya’s pasted conversation about a revised quote and leave cover.' },
  { src: '/product/home-drafts.webp', alt: 'Capture review with two tasks, their owners and due dates, and the highlighted reason for keeping the current price. The Save 3 drafts button is visible.' },
  { src: '/product/home-handover.webp', alt: 'Ada’s leave handover showing Maya as cover and the revised quote as the first priority.' },
]

const howItWorks = [
  ['Connect or paste', 'Link an available tool or paste a conversation into Capture.', frames[0]],
  ['Vimbre extracts. You confirm.', 'Review the tasks, decisions and reasons Vimbre suggests before saving them as records.', frames[1]],
  ['It keeps working for you', 'Plan your day with reasons, review the week and prepare a handover when someone is away.', frames[2]],
] as const

const features = [
  ['Listen', 'Confirm everyone has agreed before recording with your microphone. Review the transcript before asking Vimbre to draft tasks and decisions.', { src: '/product/home-listen.webp', alt: 'Listen dialog with the consent checkbox and Start recording button.' }],
  ['My day', 'Review your priorities for the day and see why each one matters.', { src: '/product/home-myday.webp', alt: 'Vimbre My day with the task list and Plan my day control.' }],
  ['Cover', 'Once a handover is approved, the cover person sees what comes first. The owner can take work back on return.', frames[2]],
  ['Handovers', 'Prepare a handover for leave, an exit or a sudden absence using the records you select.', { src: '/product/handover-sheet.webp', alt: 'Handover draft with summary, priorities, tasks and decisions.' }],
] as const

function HeroScreens() {
  const [active, setActive] = useState(0)
  const [chosen, setChosen] = useState(false)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer: ReturnType<typeof setInterval> | undefined
    function sync() {
      clearInterval(timer)
      if (!reduced.matches && !document.hidden && !chosen) timer = setInterval(() => setActive(value => (value + 1) % frames.length), 4000)
    }
    sync()
    reduced.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(timer)
      reduced.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [chosen])
  return <div className="vh-hero-product">
    <div className="vh-hero-screens">{frames.map(({ src, alt }, index) =>
      <img key={src} src={src} alt={alt} data-active={active === index} aria-hidden={active !== index} loading={index === 0 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'low'} decoding="async" />
    )}</div>
    <div className="vh-dots" role="group" aria-label="Product screenshots">{frames.map(({ alt }, index) =>
      <button type="button" key={alt} aria-label={alt} aria-pressed={active === index} onClick={() => { setActive(index); setChosen(true) }} />
    )}</div>
  </div>
}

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
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.intersectionRatio < .2) return
        reveal.unobserve(entry.target)
        if (reduced.matches) return
        const element = entry.target as HTMLElement
        element.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'translateY(0)' }], {
          duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)', delay: Number(element.dataset.reveal || 0) * 70, fill: 'backwards',
        })
      })
    }, { threshold: .2 })
    if (!reduced.matches) root.querySelectorAll('#how-it-works [data-reveal], section[aria-labelledby="live-title"] [data-reveal], .vh-founder-section [data-reveal]').forEach(node => reveal.observe(node))
    return () => { reveal.disconnect(); heroObserver.disconnect() }
  }, [])
  return { page, showSticky, supportReady }
}

export function LandingPage({ authenticated = false, loading = false }: { authenticated?: boolean; loading?: boolean }) {
  const { page, showSticky, supportReady } = useHomepageEffects()
  const signup = signupUrl()
  const start = authenticated ? '/app' : signup
  const startLabel = authenticated ? 'Go to workspace' : 'Start free'

  return <PublicFrame authenticated={authenticated} loading={loading} homepage>
    <div className="vh-home" ref={page}>
      <section className="vh-section vh-hero" aria-labelledby="hero-title">
        <div className="vh-wrap vh-hero-grid">
          <div>
            <p className="vh-eyebrow">Work continuity software</p>
            <h1 id="hero-title">Task tools track the what. Vimbre keeps the why.</h1>
            <p className="vh-hero-copy">Vimbre AI turns your meetings, chats and emails into tasks, decisions and ready made handovers. When someone’s away or leaves, the work keeps moving.</p>
            <div className="vh-actions">
              <Link className="vh-button" to={start} onClick={() => trackMarketing('cta_click', { location: 'hero' })}>{startLabel}</Link>
              <a className="vh-button vh-ghost" href="#product-demo" onClick={() => trackMarketing('tour_start', {})}>Try it below</a>
            </div>
            {!authenticated && <p className="vh-note">Free for up to 3 people. No card.</p>}
          </div>
          <HeroScreens />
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
            <Link className="vh-integration-mcp" to={authenticated?'/app/capture?connect=mcp':signup}>MCP connector <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>

      <section id="product" className="vh-section vh-panel" aria-labelledby="problem-title">
        <div className="vh-wrap">
          <div className="vh-three">
            {['Monday, 9am. “Why did we agree this price?” Nobody remembers.', 'Sarah goes on leave. Her handover is one rushed doc.', 'Dan resigns. Everything he knew leaves with him.'].map(story => <div className="vh-card" key={story}><p>{story}</p></div>)}
          </div>
          <h2 id="problem-title" className="vh-beat">Every tool you use stores the task. None of them stores the reason.</h2>
          <div className="vh-comparison">
            <div className="vh-card"><h3>Without Vimbre</h3><ul><li>Where was that decision made?</li><li>Who agreed the new deadline?</li><li>What should Sarah finish first?</li></ul><p>Searching for answers.</p></div>
            <div className="vh-card"><h3>With Vimbre</h3><ul><li>Decision recorded with its reason</li><li>Owner and deadline set</li><li>Handover ready with priorities</li></ul><p>Context kept.</p></div>
          </div>
          <p className="vh-beat"><strong>Your team already said all of this. Vimbre just didn’t let it disappear.</strong></p>
          <p>{continuityDefinition}</p>
        </div>
      </section>

      <section id="how-it-works" className="vh-section" aria-labelledby="steps-title">
        <div className="vh-wrap">
          <h2 id="steps-title">How it works</h2>
          <div className="vh-three">
            {howItWorks.map(([title, copy, photo], index) => <article className="vh-card vh-feature" data-reveal={index} key={title}>
              {index === 1 && <span className="vh-chip">AI</span>}
              <h3>{title}</h3><p>{copy}</p>
              <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
            </article>)}
          </div>
        </div>
      </section>

      <SampleConversation signup={start} />

      <section className="vh-section" aria-labelledby="live-title"><div className="vh-wrap">
        <h2 id="live-title">Already working, not a waitlist.</h2>
        <div className="vh-four">
          {features.map(([title, copy, photo], index) => <article className="vh-card vh-feature" data-reveal={index} key={title}>
            <h3>{title}</h3><p>{copy}</p>{photo && <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />}
          </article>)}
        </div>
      </div></section>

      <section className="vh-section vh-panel" aria-labelledby="audience-title"><div className="vh-wrap">
        <h2 id="audience-title">Who it’s for</h2>
        <div className="vh-three">
          {[
            ['Going on leave?', 'Prepare a handover from the work you’ve already recorded.', '/use-cases/handover'],
            ['Carrying the whole company in your head?', 'Keep client commitments, decisions and next steps together. Available to founders and individuals.', '/for-founders'],
            ['Running a team?', 'Keep who agreed, what they decided and why, even after someone leaves.', '/for-companies'],
          ].map(([title, copy, href]) => <Link className="vh-card vh-audience" key={href} to={href}><h3>{title}</h3><p>{copy}</p></Link>)}
        </div>
      </div></section>

      <section className="vh-section vh-founder-section" aria-labelledby="founder-story-title"><div className="vh-wrap">
        <div className="vh-founder-editorial">
          <figure className="vh-founder-portrait" data-reveal={0}>
            <img src="/product/favour-founder.webp" alt="Favour Dimola-Joshua, founder of Vimbre" width={640} height={850} loading="lazy" decoding="async" />
            <figcaption>Favour Dimola-Joshua<span>Founder · Glasgow</span></figcaption>
          </figure>
          <div className="vh-founder-message" data-reveal={1}>
            <p className="vh-eyebrow">Why Vimbre exists</p>
            <h2 id="founder-story-title">The reasoning behind work shouldn’t disappear.</h2>
            <blockquote>“A client once asked me when a decision was made and who agreed. I spent the evening digging through emails and chats. Vimbre exists so nobody has to do that again.”</blockquote>
          </div>
        </div>
        <div className="vh-data-trust" aria-labelledby="data-trust-title">
          <div className="vh-data-trust-heading">
            <h3 id="data-trust-title">Your data</h3>
            <Link to="/privacy">Read the privacy policy <span aria-hidden="true">↗</span></Link>
          </div>
          <ul>
            <li>You keep ownership of the content you add and create.</li>
            <li>Built-in connections use provider APIs to import the items you select.</li>
            <li>Before recording, you confirm everyone agreed. Audio is sent for transcription when you choose to transcribe it.</li>
            <li>Workspace roles determine who on your team can see each record.</li>
            <li>You can delete supported records and request account deletion. Recovery and retention periods apply.</li>
          </ul>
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
        <h2 id="pricing-title">One price per team. Most tools charge per person.</h2>
        <p>{workspaceAllowanceNote}</p>
        <div className="vh-four vh-pricing">
          {plans.filter(plan => plan.amount !== null).map(plan => <article className="vh-card" data-popular={plan.name === 'Starter'} id={'plan-' + plan.name.toLowerCase()} key={plan.name}>
            {plan.name === 'Starter' && <span className="vh-chip">Most popular</span>}
            <h3>{plan.name}</h3>
            <p className="vh-price"><strong>{plan.price}</strong><span> / month</span></p>
            <p>{plan.size}</p>
            {plan.name === 'Starter' && <p>£29 for your whole team of 10. Most tools would charge for each seat.</p>}
            {plan.amount!==null&&plan.amount>0&&<p className="vh-note">7 days free · Card required</p>}
            <ul>{plan.items.map(item => <li key={item}>{item}</li>)}</ul>
            <Link className={'vh-button' + (plan.name === 'Starter' ? '' : ' vh-ghost')} to={authenticated ? '/app/billing?plan=' + plan.name.toLowerCase() : signupUrl('?plan=' + plan.name.toLowerCase())} onClick={() => trackMarketing('cta_click', { location: 'pricing' })}>{authenticated ? 'View plan' : plan.name === 'Free' ? 'Start free' : 'Start 7-day trial'}</Link>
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
        <Link className="vh-button" to={start} onClick={() => trackMarketing('cta_click', { location: 'final' })}>{startLabel}</Link>
        {!authenticated && <p>No card required for Free.</p>}
      </div></section>
      <ContactSection />
      {showSticky && !authenticated && <div className="vh-sticky"><Link className="vh-button" to={signup} onClick={() => trackMarketing('cta_click', { location: 'sticky' })}>Start free</Link></div>}
      {supportReady && <Suspense fallback={null}><WebsiteSupport /></Suspense>}
    </div>
  </PublicFrame>
}
