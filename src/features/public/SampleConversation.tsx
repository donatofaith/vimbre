import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { trackMarketing } from './marketing-analytics'
import './sample-conversation.css'

type Phase = 'ready' | 'reading' | 'highlight' | 'done'
const scanAt = 700
const resultsAt = 1700
const example = {
  m1: 'Ben, please send the revised quote by Thursday 19 November.',
  m2: 'I’ll send it. Let’s keep the current price because',
  why: 'the supplier has already confirmed it.',
  m3: 'I’ll update the client notes by Friday 20 November. Ada is away from Monday. I’ll cover the quote follow up.',
  r1: 'Send the revised quote',
  r2: 'Update the client notes',
  dec: 'Keep the current price',
  cv: 'Ada is away from Monday. Maya will follow up on the quote.',
  wct: 'Follow up on the revised quote.',
}


export function SampleConversation({ signup }: { signup: string }) {
  const [phase, setPhase] = useState<Phase>('ready')
  const scanTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const resultTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const extractButton = useRef<HTMLButtonElement>(null)
  const output = useRef<HTMLHeadingElement>(null)
  const busy = phase === 'reading' || phase === 'highlight'
  const reason = example.why[0].toUpperCase() + example.why.slice(1)

  function clearTimers() {
    clearTimeout(scanTimer.current)
    clearTimeout(resultTimer.current)
  }

  useEffect(() => () => clearTimers(), [])
  useEffect(() => {
    const trigger = extractButton.current
    const heading = output.current
    if (phase !== 'done' || !trigger || !heading || document.activeElement !== trigger) return
    const triggerRect = trigger.getBoundingClientRect()
    const headingRect = heading.getBoundingClientRect()
    heading.focus({ preventScroll: true })
    if (triggerRect.bottom > 0 && triggerRect.top < window.innerHeight && headingRect.top > window.innerHeight * .45) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      heading.scrollIntoView({ block: 'start', behavior: reduce ? 'instant' : 'smooth' })
    }
  }, [phase])

  function extract() {
    if (phase !== 'ready') return
    extractButton.current?.focus({ preventScroll: true })
    trackMarketing('hero_demo_run', {})
    function complete() {
      setPhase('done')
      trackMarketing('tour_complete', {})
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      complete()
      return
    }
    setPhase('reading')
    scanTimer.current = setTimeout(() => setPhase('highlight'), scanAt)
    resultTimer.current = setTimeout(complete, resultsAt)
  }

  return <section className="vh-section sample-demo" id="product-demo" aria-labelledby="sample-title" data-phase={phase}>
    <noscript><style>{'.sample-demo .sample-results{visibility:visible}.sample-demo .sample-after a{visibility:visible}.sample-demo .sample-placeholder,.sample-demo #sample-extract,.sample-demo .sample-after button{visibility:hidden}'}</style></noscript>
    <div className="vh-wrap">
      <div className="sample-head">
        <p className="sample-eyebrow">Try the demo</p>
        <h2 id="sample-title" className="vh-section-title">Test Vimbre <span>at work</span></h2>
      </div>
      <div className="sample-grid">
        <div className="sample-backdrop" aria-hidden="true">
          <span className="vgs-blob" /><span className="vgs-blob" />
        </div>
        <div className="vgs-glass sample-panel sample-conversation">
          <h3 className="vgs-lab"><i aria-hidden="true" />Conversation</h3>
          <div className="sample-scan" aria-hidden="true" />
          <ul className="sample-messages">
            <li><span className="vgs-av vgs-ada" aria-hidden="true">A</span><div className="vgs-bub"><b>Ada</b>{example.m1}</div></li>
            <li><span className="vgs-av vgs-ben" aria-hidden="true">B</span><div className="vgs-bub"><b>Ben</b>{example.m2}{' '}<span className="vgs-hl sample-reason">{example.why}</span></div></li>
            <li><span className="vgs-av vgs-maya" aria-hidden="true">M</span><div className="vgs-bub"><b>Maya</b>{example.m3}</div></li>
          </ul>
          <div className="sample-action">
            <button id="sample-extract" ref={extractButton} type="button" className="vh-button" onClick={extract} aria-disabled={phase !== 'ready'}>
              {busy && <span className="sample-spinner" aria-hidden="true" />}
              {busy ? 'Reading the conversation' : phase === 'done' ? 'Done ✓' : 'Extract this'}
            </button>
            <p>No credit card required, start free</p>
          </div>
        </div>
        <div className="vgs-glass sample-panel sample-output" aria-live="polite" aria-busy={busy}>
          <h3 className="vgs-lab" ref={output} tabIndex={-1}><i aria-hidden="true" />Result</h3>
          <div className="sample-output-body">
            <p className="sample-placeholder">Tasks, a decision and a handover draft will appear here.</p>
            <div className="sample-results">
              <div className="vgs-row"><span className="vgs-tag">Task</span><div><div className="vgs-rt">{example.r1}</div><div className="vgs-rm">Ben · 19 November 2026</div></div></div>
              <div className="vgs-row"><span className="vgs-tag">Task</span><div><div className="vgs-rt">{example.r2}</div><div className="vgs-rm">Maya · 20 November 2026</div></div></div>
              <div className="vgs-row vgs-dec"><span className="vgs-tag">Decision</span><div><div className="vgs-rt">{example.dec}</div><div className="vgs-rm"><span className="vgs-hl">{reason}</span></div></div></div>
              <div className="vgs-glass sample-handover">
                <h4 className="vgs-lab"><i aria-hidden="true" />Handover draft</h4>
                <div className="sample-small">Cover person</div>
                <div className="sample-cover"><span className="vgs-av vgs-maya" aria-hidden="true">M</span><span>{example.cv}</span></div>
                <div className="sample-small">What comes first</div>
                <div className="vgs-rt">{example.wct}</div>
              </div>
            </div>
          </div>
          <div className="sample-after">
            <Link className="vh-button" to={signup} onClick={() => trackMarketing('cta_click', { location: 'hero' })}>Start free <span aria-hidden="true">→</span></Link>
            <button type="button" className="vh-button vh-ghost" onClick={() => {
              setPhase('ready')
              extractButton.current?.focus()
            }}>Try again</button>
          </div>
        </div>
      </div>
    </div>
  </section>
}
