import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { industries } from './industry-examples'
import { trackMarketing } from './marketing-analytics'
import './sample-conversation.css'

type Phase = 'ready' | 'reading' | 'highlight' | 'done'
const scanAt = 700
const resultsAt = 1700

export function SampleConversation({ signup }: { signup: string }) {
  const id = useId()
  const [industry, setIndustry] = useState(0)
  const [phase, setPhase] = useState<Phase>('ready')
  const scanTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const resultTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const extractButton = useRef<HTMLButtonElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const output = useRef<HTMLHeadingElement>(null)
  const busy = phase === 'reading' || phase === 'highlight'
  const example = industries[industry]
  const reason = example.why[0].toUpperCase() + example.why.slice(1)

  function clearTimers() {
    clearTimeout(scanTimer.current)
    clearTimeout(resultTimer.current)
  }

  useEffect(() => () => clearTimers(), [])
  useEffect(() => {
    if (phase === 'done' && document.activeElement === extractButton.current) output.current?.focus({ preventScroll: true })
  }, [phase])

  function pick(index: number) {
    clearTimers()
    setIndustry(index)
    setPhase('ready')
  }

  function extract() {
    if (phase !== 'ready') return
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
        <h2 id="sample-title">Watch a conversation become work</h2>
      </div>
      <div className="sample-chips" ref={tabs} role="tablist" aria-label="Choose an example">
        {industries.map(({ n }, i) => <button key={n} id={`${id}-tab-${i}`} type="button" role="tab" className="sample-chip"
          aria-selected={industry === i} aria-controls={`${id}-example`} tabIndex={industry === i ? 0 : -1}
          onClick={() => pick(i)} onKeyDown={event => {
            const count = industries.length
            const next = event.key === 'ArrowRight' ? (i + 1) % count
              : event.key === 'ArrowLeft' ? (i + count - 1) % count
                : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : -1
            if (next < 0) return
            event.preventDefault()
            pick(next)
            const row = tabs.current
            const target = row?.querySelectorAll('button')[next]
            target?.focus({ preventScroll: true })
            if (row && target) {
              const bounds = row.getBoundingClientRect()
              const chip = target.getBoundingClientRect()
              if (chip.left < bounds.left || chip.right > bounds.right) {
                row.scrollLeft += (chip.left + chip.right - bounds.left - bounds.right) / 2
              }
            }
          }}>{n}</button>)}
      </div>
      <div className="sample-grid" id={`${id}-example`} role="tabpanel" aria-labelledby={`${id}-tab-${industry}`}>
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
        </div>
      </div>
      <div className="sample-after">
        <Link className="vh-button" to={signup} onClick={() => trackMarketing('cta_click', { location: 'hero' })}>Start free <span aria-hidden="true">→</span></Link>
        <button type="button" className="vh-button vh-ghost" onClick={() => {
          pick(industry)
          extractButton.current?.focus()
        }}>Try again</button>
      </div>
    </div>
  </section>
}
