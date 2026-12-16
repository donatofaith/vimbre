import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PublicFrame } from './PublicFrame'
import { ContactSection } from './ContactSection'
import { FAQ } from './PublicSections'
import {PricingShowcase} from './PricingShowcase'
import { signupUrl, trackMarketing } from './marketing-analytics'
import { SampleConversation } from './SampleConversation'
import { CaptureSourceLogo } from '../capture/CaptureSourceLogo'
import { homepageFaq } from './homepage-content'
import { HeroGlassLayout } from './HeroGlassStage'
import { HowItWorks } from './HowItWorks'
import './homepage.css'
import './hero-conversion.css'

const heroWords = ['chats', 'emails', 'meetings'] as const
function useHeroWord() {
  const [word, setWord] = useState(0)
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (preference.matches) return
    const timer = window.setInterval(() => setWord(current => (current + 1) % heroWords.length), 5000)
    return () => window.clearInterval(timer)
  }, [])
  return heroWords[word]
}

function HeroDemoVideo() {
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const halfTracked = useRef(false)
  const playTracked = useRef(false)
  async function play() {
    if (!video.current) return
    try { await video.current.play(); setPlaying(true) }
    catch { setPlaying(false) }
  }
  return <div id="hero-demo-video" className="vh-hero-video" data-playing={playing} aria-label="Vimbre product demonstration">
    <img className="vh-hero-video-poster" src="/product/home-capture.webp" alt="" loading="eager" fetchPriority="high" width="1200" height="675" />
    <video ref={video} className="vh-hero-video-player" controls playsInline preload="none" muted
      onPlay={() => { setPlaying(true); if (!playTracked.current) { playTracked.current = true; trackMarketing("hero_video_play", {}) } }} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); halfTracked.current = false }} onTimeUpdate={() => { const player = video.current; if (!halfTracked.current && player && player.duration > 0 && player.currentTime / player.duration >= .5) { halfTracked.current = true; trackMarketing("hero_video_50_percent", {}) } }}>
      <source src="/product/vimbre-demo.mp4" type="video/mp4" />
    </video>
    {!playing && <button className="vh-hero-video-play" type="button" onClick={() => void play()} aria-label="Play Vimbre demo"><span aria-hidden="true">▶</span></button>}
  </div>
}

const WebsiteSupport = lazy(() => import('./WebsiteSupport').then(module => ({ default: module.WebsiteSupport })))
const marketingIntegrations = [
  { id: 'teams', name: 'Microsoft Teams' }, { id: 'trello', name: 'Trello' }, { id: 'slack', name: 'Slack' },
  { id: 'outlook', name: 'Outlook' }, { id: 'github', name: 'GitHub' }, { id: 'asana', name: 'Asana' },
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
      '#integrations .vh-eyebrow', '#product .vh-card', '#product .vh-beat', '#how-it-works > .vh-wrap h2', '.hiw-step-copy',
      '#product-demo .sample-head > *', '#product-demo .sample-panel', '.vh-founder-section [data-reveal]', '.vh-trust-links',
      '#pricing > .vh-wrap > h2', '#pricing .vh-pricing > article', '#pricing .vh-enterprise', '#questions h2', '#questions .rs-faq-list > details',
      '.vh-closing h2', '.vh-closing-actions', '#contact .contact-intro', '#contact .contact-card',
    ].join(','))
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return
      reveal.unobserve(entry.target)
      ;(entry.target as HTMLElement).dataset.scrollReveal = 'entered'
    }), { rootMargin: '0px 0px -96px' })
    if (!reduced.matches) targets.forEach(element => {
      if (element.getBoundingClientRect().top < window.innerHeight) return
      element.dataset.scrollReveal = 'waiting'; reveal.observe(element)
    })
    const resetReveal = () => { reveal.disconnect(); targets.forEach(element => { delete element.dataset.scrollReveal }) }
    const onMotionPreferenceChange = () => { if (reduced.matches) resetReveal() }
    reduced.addEventListener('change', onMotionPreferenceChange)
    return () => { resetReveal(); heroObserver.disconnect(); reduced.removeEventListener('change', onMotionPreferenceChange) }
  }, [])
  return { page, showSticky, supportReady }
}

export function LandingPage({ authenticated = false, loading = false }: { authenticated?: boolean; loading?: boolean }) {
  const { page, showSticky, supportReady } = useHomepageEffects()
  const heroWord = useHeroWord()
  const signup = signupUrl()
  const start = authenticated ? '/app' : signup
  const startLabel = authenticated ? 'Go to workspace' : 'Start free'

  return <PublicFrame authenticated={authenticated} loading={loading} homepage>
    <div className="vh-home" ref={page}>
      <section className="vh-section vh-hero" aria-labelledby="hero-title">
        <HeroGlassLayout actions={<>
          <div className="vh-actions">
            <Link className="vh-button" to={start} onClick={() => { trackMarketing('cta_click', { location: 'hero' }); trackMarketing('hero_primary_click', {}) }}>{startLabel}</Link>
            <a className="vh-button vh-ghost" href="#hero-demo-video" onClick={() => trackMarketing('tour_start', {})}>Watch the demo</a>
          </div>
          {!authenticated && <p className="vh-note">Free for teams up to 3. 14 day trial on paid plans. No card needed.</p>}
        </>}>
          <p className="vh-eyebrow">AI WORK MANAGEMENT SOFTWARE</p>
          <h1 id="hero-title"><span className="vh-hero-sr">Turn chats into tasks, decisions and handovers.</span><span aria-hidden="true">Turn </span><span className="vh-hero-cycle" aria-hidden="true"><span className="vh-hero-cycle-width">meetings</span><span className="vh-hero-accent">{heroWord}</span></span><span aria-hidden="true"> into tasks, decisions and handovers.</span></h1>
          <p className="vh-hero-copy">Keep decisions, owners and next steps clear, so work continues when someone is away or leaves.</p>
        </HeroGlassLayout>
        <div className="vh-wrap vh-hero-media-wrap"><HeroDemoVideo /><a className="vh-hero-demo-link" href="#product-demo" onClick={() => trackMarketing('tour_start', {})}>Try it on your own chat</a></div>
      </section>

      <section className="vh-backed" aria-label="ElevenLabs Startup Grant recipient"><div className="vh-wrap vh-backed-inner"><div className="vh-backed-glass"><p>ElevenLabs Startup Grant recipient</p><span className="vh-backed-divider" aria-hidden="true" /><img src="/brand/elevenlabs-logo-black.svg" alt="ElevenLabs" width="176" height="34" loading="lazy" /></div></div></section>

      <section id="integrations" className="vh-tools" aria-label="Works with the tools you already use"><div className="vh-wrap"><p className="vh-eyebrow">Works with the tools you already use</p><div className="vh-integration-row" role="group" aria-label="Available built-in integrations">
        <div className="vh-integration-marquee"><div className="vh-integration-track"><div className="vh-integration-set">{marketingIntegrations.map(({id,name})=><Link className="vh-integration-mark" to={authenticated?'/app/settings#connections':signup} key={id} title={name} aria-label={name+" integration"}><CaptureSourceLogo provider={id}/><span className="vh-integration-name">{name}</span></Link>)}</div><div className="vh-integration-set vh-integration-set-copy" aria-hidden="true">{marketingIntegrations.map(({id,name})=><span className="vh-integration-mark" key={id}><CaptureSourceLogo provider={id}/><span className="vh-integration-name">{name}</span></span>)}</div></div></div>
        <Link className="vh-integration-mcp" to={authenticated?'/app/capture?connect=mcp':signup}>MCP connector <span aria-hidden="true">↗︎</span></Link>
      </div></div></section>

      <section id="product" className="vh-section vh-panel" aria-labelledby="problem-title"><div className="vh-wrap"><div className="vh-three">{['Monday, 9am. “Why did we agree this price?” Nobody remembers.', 'Sarah goes on leave. Her handover is one rushed doc.', 'Dan resigns. Everything he knew leaves with him.'].map((story, i) => <div className="vh-card" key={story} data-reveal={i}><p>{story}</p></div>)}</div><h2 id="problem-title" className="vh-beat">Every tool you use stores the task. None of them stores the reason.</h2><div className="vh-comparison"><div className="vh-card vh-comparison-card" data-state="without" data-reveal={0}><h3>Without Vimbre</h3><ul><li>The decision is buried across chat, email and meeting notes.</li><li>The task has a deadline, but no record of why it changed.</li><li>When someone is away, the next person has to reconstruct the work.</li></ul><p>Time is lost rebuilding context.</p></div><div className="vh-card vh-comparison-card" data-state="with" data-reveal={1}><h3>With Vimbre</h3><ul><li>The confirmed decision stays with its reason.</li><li>The owner, deadline and next step remain connected.</li><li>A reviewed handover shows what comes first and what needs approval.</li></ul><p>Work continues from a trusted record.</p></div></div></div></section>
      <HowItWorks />
      <SampleConversation signup={start} />

      <section className="vh-section vh-founder-section" aria-labelledby="founder-story-title"><div className="vh-wrap"><div className="vh-founder-editorial"><figure className="vh-founder-portrait" data-reveal={0}><img src="/product/favour-founder.jpg" alt="Favour Dimola-Joshua, founder of Vimbre" width={640} height={850} loading="lazy" decoding="async" /><figcaption>Favour Dimola-Joshua<span>Founder</span></figcaption></figure><div className="vh-founder-message" data-reveal={1}><p className="vh-eyebrow">Why Vimbre exists</p><h2 id="founder-story-title">The reasoning behind work shouldn’t disappear.</h2><blockquote>“A client once asked me when a decision was made and who agreed. I spent the evening digging through emails and chats. Vimbre exists so nobody has to do that again.”</blockquote></div></div><div className="vh-trust-links" aria-label="Get started or try the demo"><div><h3>Keep the work moving.</h3><p>See how Vimbre turns the conversations your team already has into a clear next step.</p></div><div className="vh-trust-actions"><Link className="vh-button" to={start} onClick={() => trackMarketing('cta_click', { location: 'final' })}>{authenticated ? 'Open workspace' : 'Start free'} <span aria-hidden="true">→</span></Link><a className="vh-button vh-ghost" href="#product-demo" onClick={() => trackMarketing('tour_start', {})}>Try the demo <span aria-hidden="true">↗</span></a></div></div></div></section>

      <section id="pricing" className="vh-section vp-section" aria-labelledby="pricing-title"><div className="vh-wrap"><div className="vp-intro"><h2 id="pricing-title">One price per workspace.</h2><p>Transcription minutes and connected tool limits are shared across each workspace.</p></div><PricingShowcase authenticated={authenticated} /></div></section>
      <section id="questions" className="vh-section" aria-labelledby="faq-title"><div className="vh-wrap vh-faq"><h2 id="faq-title">Frequently asked questions</h2><FAQ entries={homepageFaq} /></div></section>
      <section className="vh-section vh-closing" aria-labelledby="closing-title"><div className="vh-wrap"><h2 id="closing-title">You’ll forget. Vimbre won’t.</h2><div className="vh-closing-actions" data-reveal={1}><Link className="vh-button" to={start} onClick={() => trackMarketing('cta_click', { location: 'final' })}>{startLabel}</Link>{!authenticated && <p className="vh-free-forever">Free plan, forever.</p>}</div></div></section>
      <ContactSection />
      {showSticky && !authenticated && <div className="vh-sticky"><Link className="vh-button" to={signup} onClick={() => trackMarketing('cta_click', { location: 'sticky' })}>Start free</Link></div>}
      {supportReady && <Suspense fallback={null}><WebsiteSupport /></Suspense>}
    </div>
  </PublicFrame>
}
