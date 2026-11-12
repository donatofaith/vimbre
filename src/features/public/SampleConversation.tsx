import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { trackMarketing } from './marketing-analytics'

const conversation = [
  ['Ada', 'Ben, please send the revised quote by Thursday 19 November.'],
  ['Ben', 'I’ll send it. Let’s keep the current price because the supplier has already confirmed it.'],
  ['Maya', 'I’ll update the client notes by Friday 20 November. Ada is away from Monday. I’ll cover the quote follow up.'],
]

export function SampleConversation({ signup }: { signup: string }) {
  const [phase, setPhase] = useState<'ready' | 'loading' | 'done'>('ready')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const output = useRef<HTMLHeadingElement>(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (phase === 'done') output.current?.focus({ preventScroll: true })
  }, [phase])
  function extract() {
    if (phase !== 'ready') return
    setPhase('loading')
    trackMarketing('hero_demo_run', {})
    timer.current = setTimeout(() => {
      setPhase('done')
      trackMarketing('tour_complete', {})
    }, 1500)
  }
  return <section className="vh-section vh-panel" id="product-demo" aria-labelledby="sample-title">
    <div className="vh-wrap">
      <h2 id="sample-title">Watch a conversation become work</h2>
      <div className="vh-demo">
        <div className="vh-card vh-demo-conversation">
          <h3>Conversation</h3>
          <ul className="vh-thread">{conversation.map(([name, text], index) => <li key={index}><strong>{name}</strong><p>{text}</p></li>)}</ul>
          <div className="vh-demo-action">
            <button type="button" className="vh-button" onClick={extract} disabled={phase !== 'ready'}>Extract this</button>
            <p className="vh-note">Sample conversation. Sign up to run your own.</p>
          </div>
        </div>
        <div className="vh-card vh-demo-output" aria-busy={phase === 'loading'}>
          {phase === 'ready' && <p>Tasks, a decision and a handover draft will appear here.</p>}
          {phase === 'loading' && <><p role="status">Extracting work…</p><div className="vh-shimmer" aria-hidden="true"><i/><i/><i/></div></>}
          {phase === 'done' && <>
            <h3 ref={output} tabIndex={-1}>Review drafts</h3>
            <dl className="vh-results">
              <div><dt>Task</dt><dd><strong>Send the revised quote</strong><span>Ben · 19 November 2026</span></dd></div>
              <div><dt>Task</dt><dd><strong>Update the client notes</strong><span>Maya · 20 November 2026</span></dd></div>
              <div><dt>Decision</dt><dd><strong>Keep the current price</strong><mark>The supplier has already confirmed it.</mark></dd></div>
              <div><dt>Handover</dt><dd>Ada is away from Monday. Maya will follow up on the quote.</dd></div>
            </dl>
            <div className="vh-demo-action">
              <Link className="vh-button" to={signup} onClick={() => trackMarketing('cta_click', { location: 'hero' })}>Start free</Link>
              <p className="vh-note">Now try it with your own.</p>
            </div>
          </>}
        </div>
      </div>
    </div>
  </section>
}
