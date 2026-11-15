import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent, ReactNode } from 'react'
import './how-it-works.css'

const steps = [
  ['Connect or paste', 'Link an available tool or paste a conversation into Capture.'],
  ['Vimbre extracts. You confirm.', 'Review the tasks, decisions and reasons Vimbre suggests before saving them as records.'],
  ['It keeps working for you', 'Plan your day with reasons, review the week and prepare a handover when someone is away.'],
] as const

const delay = (seconds: number) => ({ '--hiw-delay': `${seconds}s` }) as CSSProperties

const blobs = [
  { width: 420, height: 380, left: '2%', top: '8%', '--blob-color': '#2f80ed', opacity: .5 },
  { width: 380, height: 340, right: 0, top: '30%', '--blob-color': '#5ac8fa', opacity: .5 },
  { width: 300, height: 280, left: '36%', top: '-4%', '--blob-color': '#7c5cff', opacity: .34 },
  { width: 260, height: 240, right: '14%', bottom: '-2%', '--blob-color': '#ffb88c', opacity: .4 },
]

function Backdrop() {
  return <div className="hiw-backdrop" aria-hidden="true">
    {blobs.map(blob => <span className="vgs-blob" key={blob['--blob-color']} style={blob as CSSProperties} />)}
  </div>
}

function Panel({ title, tone, className = '', ai, children }: {
  title: string; tone?: 'green' | 'violet'; className?: string; ai?: boolean; children: ReactNode
}) {
  return <div className={`vgs-glass hiw-panel ${className}`}>
    <div className="vgs-lab"><i data-tone={tone} aria-hidden="true" />{title}{ai && <span className="hiw-ai">AI</span>}</div>
    {children}
  </div>
}

function Scene({ step }: { step: number }) {
  if (step === 0) return <Panel title="Capture">
    <div className="hiw-tools hiw-reveal" style={delay(.1)}>
      <span>Link a tool</span>
      <span className="hiw-chip"><i style={{ background: '#5b5fc7' }} />Teams</span>
      <span className="hiw-chip"><i style={{ background: '#e01e5a' }} />Slack</span>
      <span className="hiw-chip"><i style={{ background: '#0a64ad' }} />Outlook</span>
    </div>
    <div className="hiw-or hiw-reveal" style={delay(.3)}>or paste a conversation</div>
    <div className="hiw-paste">
      <div className="vgs-bub hiw-reveal" style={delay(.55)}><b>Ada</b>Ben, please send the revised quote by Thursday 19 November.</div>
      <div className="vgs-bub hiw-reveal" style={delay(.95)}><b>Ben</b>I’ll send it. Let’s keep the current price because the supplier has already confirmed it.</div>
      <div className="vgs-bub hiw-reveal" style={delay(1.35)}><b>Maya</b>I’ll update the client notes by Friday 20 November. Ada is away from Monday. I’ll cover the quote follow up.</div>
    </div>
    <span className="hiw-action hiw-extract hiw-reveal" style={delay(1.9)}>Extract</span>
  </Panel>

  if (step === 1) return <Panel title="Review drafts" tone="green" ai>
    <div className="hiw-rows">
      <div className="vgs-row hiw-reveal" style={delay(.15)}><span className="vgs-tag">Task</span><div><div className="vgs-rt">Send the revised quote</div><div className="vgs-rm">Ben · 19 November 2026</div></div><span className="hiw-check" style={delay(.9)} aria-hidden="true" /></div>
      <div className="vgs-row hiw-reveal" style={delay(.35)}><span className="vgs-tag">Task</span><div><div className="vgs-rt">Update the client notes</div><div className="vgs-rm">Maya · 20 November 2026</div></div><span className="hiw-check" style={delay(1.3)} aria-hidden="true" /></div>
      <div className="vgs-row vgs-dec hiw-reveal" style={delay(.55)}><span className="vgs-tag">Decision</span><div><div className="vgs-rt">Keep the current price</div><div className="vgs-rm"><span className="vgs-hl hiw-highlight" style={delay(1.2)}>The supplier has already confirmed it.</span></div></div><span className="hiw-check" style={delay(1.7)} aria-hidden="true" /></div>
    </div>
    <div className="hiw-save-wrap hiw-reveal" style={delay(.8)}>
      <span className="hiw-action hiw-save"><span aria-hidden="true">Save 3 drafts</span><span>Saved ✓</span></span>
    </div>
  </Panel>

  return <div className="hiw-duo">
    <Panel title="My day" className="hiw-day">
      <div className="hiw-rows">
        <div className="vgs-row hiw-reveal" style={delay(.1)}><div><div className="vgs-rt">Follow up on the revised quote</div><div className="vgs-rm">Why: the price is already confirmed</div></div><span className="hiw-first">First</span></div>
        <div className="vgs-row hiw-reveal" style={delay(.3)}><div><div className="vgs-rt">Update the client notes</div><div className="vgs-rm">Due Friday 20 November</div></div></div>
      </div>
    </Panel>
    <Panel title="Handover" tone="violet" className="hiw-handover">
      <div className="hiw-handover-body hiw-reveal" style={delay(.7)}>
        <div className="hiw-banner">Ada is away from Monday</div>
        <div className="hiw-small">Cover person</div>
        <div className="hiw-cover"><span className="vgs-av vgs-maya" aria-hidden="true">M</span><div><div className="vgs-big">Maya</div><div className="vgs-rm">Sees what comes first, and why.</div></div></div>
        <div className="hiw-small">What comes first</div><div className="vgs-rt">Follow up on the revised quote.</div>
      </div>
    </Panel>
  </div>
}

const motionQuery = '(prefers-reduced-motion: no-preference)'
const pinnedQuery = `(min-width: 900px) and ${motionQuery}`

export function HowItWorks() {
  const track = useRef<HTMLDivElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const activeStep = useRef(0)

  useEffect(() => {
    const element = track.current
    const pinned = pin.current
    if (!element || !pinned) return
    const media = window.matchMedia(pinnedQuery)
    const motion = window.matchMedia(motionQuery)
    let frame: number | null = null
    let lastScrollFrame = 0
    let slowFrames = 0
    function update(now: number) {
      frame = null
      if (!media.matches || !element || !pinned) return
      const { height, top } = element.getBoundingClientRect()
      const offset = parseFloat(getComputedStyle(pinned).top) || 0
      const travel = height - pinned.offsetHeight
      if (travel <= 0) return
      if (top <= offset && top >= offset - travel && element.dataset.lite !== 'true') {
        const gap = now - lastScrollFrame
        lastScrollFrame = now
        slowFrames = gap > 120 ? 0 : gap > 30 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
        if (slowFrames >= 6) element.dataset.lite = 'true'
      }
      const next = Math.max(0, Math.min(steps.length - 1, Math.floor((offset - top) / travel * steps.length)))
      if (activeStep.current === next) return
      activeStep.current = next
      setActive(next)
    }
    function schedule() {
      if (frame === null && media.matches) frame = window.requestAnimationFrame(update)
    }

    const sceneObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && motion.matches) {
          entry.target.setAttribute('data-entered', 'true')
          sceneObserver.unobserve(entry.target)
        }
      }
    }, { threshold: .35 })
    element.querySelectorAll('.hiw-mobile-scene, .hiw-stage').forEach(scene => sceneObserver.observe(scene))

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    media.addEventListener('change', schedule)
    schedule()
    return () => {
      sceneObserver.disconnect()
      if (frame !== null) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      media.removeEventListener('change', schedule)
    }
  }, [])

  function scrollToStep(index: number) {
    const element = track.current
    const pinned = pin.current
    if (!element || !pinned || !window.matchMedia(pinnedQuery).matches) return
    const { height, top } = element.getBoundingClientRect()
    const offset = parseFloat(getComputedStyle(pinned).top) || 0
    window.scrollTo({
      top: window.scrollY + top - offset + (height - pinned.offsetHeight) * (index + .5) / steps.length,
      behavior: 'smooth',
    })
  }

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return
    const stage = event.currentTarget
    const rect = stage.getBoundingClientRect()
    stage.style.setProperty('--hiw-tilt-y', `${((event.clientX - rect.left) / rect.width - .5) * 5}deg`)
    stage.style.setProperty('--hiw-tilt-x', `${-((event.clientY - rect.top) / rect.height - .5) * 4}deg`)
  }

  return <section id="how-it-works" className="vh-section hiw" aria-labelledby="steps-title">
    <div className="vh-wrap"><h2 id="steps-title">How it works</h2></div>
    <div className="hiw-track" ref={track}>
      <div className="vh-wrap hiw-pin" ref={pin}>
        <ol className="hiw-steps">
          {steps.map(([title, text], i) => <li key={title} className="hiw-step" data-active={active === i}>
            <div className="hiw-step-copy">
              <h3><span className="hiw-number" aria-hidden="true">{i + 1}</span>{title}</h3>
              <p>{text}</p>
              <button type="button" className="hiw-step-button" aria-label={title} aria-current={active === i ? 'step' : undefined}
                aria-controls={`hiw-scene-${i}`} onClick={() => scrollToStep(i)} />
            </div>
            <div className="hiw-mobile-scene"><Backdrop /><Scene step={i} /></div>
          </li>)}
        </ol>
        <div className="hiw-stage" onPointerMove={tilt} onPointerLeave={event => {
          event.currentTarget.style.removeProperty('--hiw-tilt-x')
          event.currentTarget.style.removeProperty('--hiw-tilt-y')
        }}>
          <Backdrop />
          {steps.map(([title], i) => <div key={title} id={`hiw-scene-${i}`} className="hiw-scene" data-active={active === i}
            aria-hidden={active !== i}><div className="hiw-tilt"><Scene step={i} /></div></div>)}
        </div>
      </div>
    </div>
  </section>
}
