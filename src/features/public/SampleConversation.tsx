import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { trackMarketing } from './marketing-analytics'
import { EXAMPLE_TEXT, exampleResults, generateDemoHandover, readDemoResults, type DemoResults } from './demo-workflow'
import { LoopAvatar } from './LoopStory'
import './sample-conversation.css'

type Phase = 'ready' | 'reading' | 'highlight' | 'done'
const scanAt = 700
const resultsAt = 1700
const limit = 3000
const limitMessage = "You've used today's free extraction. Create an account to continue with Vimbre."

const thread = [
  { name: 'Maya', initial: 'M', tone: 'vgs-maya', text: 'Tom, please send the supplier quote by Friday.' },
  { name: 'Tom', initial: 'T', tone: 'vgs-ben', text: 'I’ll send it. Priya will cover the invoice follow up while I’m away.' },
]
const threadLength = thread.reduce((total, message) => total + message.text.length, 0)

export function SampleConversation({ signup, authenticated = false }: { signup: string; authenticated?: boolean }) {
  const [typed, setTyped] = useState(threadLength)
  const [editing, setEditing] = useState(false)
  const section = useRef<HTMLElement>(null)
  // The example plays once by itself. Any press inside the demo stops it.
  const stopIntro = useRef<() => void>(() => undefined)
  const [phase, setPhase] = useState<Phase>('ready')
  const [input, setInput] = useState(EXAMPLE_TEXT)
  const [example, setExample] = useState(true)
  const [results, setResults] = useState<DemoResults | null>(null)
  const [handover, setHandover] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const scanTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const resultTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const controller = useRef<AbortController | null>(null)
  const pending = useRef(false)
  const extractButton = useRef<HTMLButtonElement>(null)
  const inputField = useRef<HTMLTextAreaElement>(null)
  const output = useRef<HTMLHeadingElement>(null)
  const busy = phase === 'reading' || phase === 'highlight'

  function clearWork() {
    clearTimeout(scanTimer.current)
    clearTimeout(resultTimer.current)
    controller.current?.abort()
    controller.current = null
  }
  useEffect(() => () => clearWork(), [])
  useEffect(() => {
    const element = section.current
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches || element.getBoundingClientRect().top < window.innerHeight) return
    let timer: ReturnType<typeof setInterval> | undefined
    const scene = element.querySelector('.sample-conversation') ?? element
    setTyped(0)
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      watch.disconnect()
      let count = 0
      timer = setInterval(() => {
        count += 1
        setTyped(count)
        if (count < threadLength) return
        clearInterval(timer)
        scanTimer.current = setTimeout(() => setPhase('reading'), 500)
        resultTimer.current = setTimeout(() => { setResults(exampleResults()); setPhase('done') }, 500 + resultsAt)
      }, 28)
    }, { threshold: .35 })
    watch.observe(scene)
    stopIntro.current = () => { watch.disconnect(); clearInterval(timer); setTyped(threadLength) }
    return () => { watch.disconnect(); clearInterval(timer) }
  }, [])
  useEffect(() => {
    const trigger = extractButton.current
    const heading = output.current
    if (phase !== 'done' || !trigger || !heading || document.activeElement !== trigger) return
    const triggerRect = trigger.getBoundingClientRect()
    const headingRect = heading.getBoundingClientRect()
    heading.focus({ preventScroll: true })
    if (triggerRect.bottom > 0 && triggerRect.top < window.innerHeight && headingRect.top > window.innerHeight * .45) {
      heading.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    }
  }, [phase])

  function resetOutput() {
    stopIntro.current()
    clearWork()
    setEditing(false)
    pending.current = false
    setPhase('ready')
    setResults(null)
    setHandover('')
    setError('')
    setCopied(false)
  }
  function loadExample() {
    resetOutput()
    setInput(EXAMPLE_TEXT)
    setExample(true)
    extractButton.current?.focus()
  }
  function writeOwn() {
    resetOutput()
    setInput('')
    setExample(false)
    requestAnimationFrame(() => inputField.current?.focus())
  }
  function changeInput(value: string) {
    if (busy) return
    setInput(value)
    setExample(false)
    if (results || handover || error) resetOutput()
  }
  function animate(complete: () => void) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      complete()
      return
    }
    setPhase('reading')
    scanTimer.current = setTimeout(() => setPhase('highlight'), scanAt)
    resultTimer.current = setTimeout(complete, resultsAt)
  }

  async function extract() {
    if (busy || pending.current) return
    setError('')
    if (!input.trim()) { setError('Enter or paste a conversation to continue.'); return }
    if (input.length > limit) { setError('Your conversation is too long. Please reduce it to 3,000 characters or fewer.'); return }
    resetOutput()
    pending.current = true
    extractButton.current?.focus({ preventScroll: true })
    trackMarketing('demo_extract_click', {})
    trackMarketing('hero_demo_run', {})
    if (example && input === EXAMPLE_TEXT) {
      animate(() => {
        setResults(exampleResults())
        setPhase('done')
        pending.current = false
        trackMarketing('tour_complete', {})
      })
      return
    }
    setPhase('reading')
    scanTimer.current = setTimeout(() => setPhase('highlight'), scanAt)
    const request = new AbortController()
    controller.current = request
    const timeout = setTimeout(() => request.abort(), 35000)
    try {
      const { data, error: failure } = await supabase.functions.invoke('public-demo', { body: { text: input }, signal: request.signal })
      let response = data
      if (failure && 'context' in failure && failure.context instanceof Response) {
        try { response = await failure.context.json() } catch { /* Keep the retry message. */ }
      }
      if (failure || response?.ok !== true) {
        setError(response?.code === 'used' ? limitMessage : 'We could not extract that conversation. Please try again.')
        setPhase('ready')
        pending.current = false
        return
      }
      const parsed = readDemoResults(response)
      const show = () => { setResults(parsed); setPhase('done'); pending.current = false; trackMarketing('tour_complete', {}) }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) show()
      else resultTimer.current = setTimeout(show, Math.max(0, resultsAt - scanAt))
    } catch {
      setError('We could not extract that conversation. Please try again.')
      setPhase('ready')
      pending.current = false
    } finally {
      clearTimeout(timeout)
      controller.current = null
    }
  }

  function editTask(id: string, field: 'title' | 'details' | 'owner' | 'due_date' | 'notes', value: string) {
    setResults(current => current && { ...current, tasks: current.tasks.map(task => task.id === id ? { ...task, [field]: value } : task) })
  }
  function editDecision(id: string, field: 'decision' | 'reason' | 'owner' | 'date' | 'notes', value: string) {
    setResults(current => current && { ...current, decisions: current.decisions.map(decision => decision.id === id ? { ...decision, [field]: value } : decision) })
  }
  function remove(kind: 'tasks' | 'decisions', id: string) {
    setResults(current => current && { ...current, [kind]: current[kind].filter(item => item.id !== id) })
  }
  function tryAgain() {
    resetOutput()
    if (!example) requestAnimationFrame(() => inputField.current?.focus())
    else extractButton.current?.focus()
  }

  return <section ref={section} className="vh-section sample-demo" id="product-demo" aria-labelledby="sample-title" data-phase={phase}>
    <div className="vh-wrap">
      <div className="sample-head">
        <p className="sample-eyebrow">Try it out</p>
        <h2 id="sample-title" className="vh-section-title">Test Vimbre <span>at work</span></h2>
      </div>
      <div className="sample-grid">
        <div className="sample-backdrop" aria-hidden="true"><span className="vgs-blob" /><span className="vgs-blob" /></div>
        <div className="sample-person" aria-hidden="true"><LoopAvatar mood="curious" /></div>
        <div className="vgs-glass sample-panel sample-conversation">
          <h3 className="vgs-lab"><i aria-hidden="true" />Conversation</h3>
          <div className="sample-scan" aria-hidden="true" />
          {example ? <ul className="sample-messages">
            {thread.map((message, i) => {
              const start = thread.slice(0, i).reduce((total, earlier) => total + earlier.text.length, 0)
              const shown = Math.min(message.text.length, Math.max(0, typed - start))
              return <li key={message.name} data-waiting={typed < threadLength && shown === 0}><span className={`vgs-av ${message.tone}`} aria-hidden="true">{message.initial}</span><div className="vgs-bub"><b>{message.name}</b>{shown === message.text.length ? message.text : <><span>{message.text.slice(0, shown)}</span><span className="sample-untyped">{message.text.slice(shown)}</span></>}</div></li>
            })}
          </ul> : <label className="sample-input-label">Your conversation
            <textarea ref={inputField} className="sample-input" value={input} onChange={event => changeInput(event.target.value)} disabled={busy} rows={9} placeholder="Paste a conversation or meeting notes here." aria-invalid={Boolean(error)} aria-describedby={error ? 'sample-error' : undefined} />
          </label>}
          <div className="sample-action">
            <div className="sample-source-actions">
              <button type="button" onClick={() => { if (example) writeOwn(); else inputField.current?.focus() }} disabled={busy} aria-pressed={!example}>Write your own</button>
              <button type="button" onClick={loadExample} disabled={busy} aria-pressed={example}>Try example</button>
            </div>
            <button id="sample-extract" ref={extractButton} type="button" className="vh-button" onClick={() => void extract()} disabled={busy}>
              {busy && <span className="sample-spinner" aria-hidden="true" />}
              {busy ? 'Reading the conversation' : 'Extract this'}
            </button>
            {error && <p id="sample-error" className="sample-error" role="alert">{error}{error === limitMessage && <> <Link to={signup}>Start free</Link></>}</p>}
          </div>
        </div>
        <div className="vgs-glass sample-panel sample-output" aria-live="polite" aria-busy={busy}>
          <h3 className="vgs-lab" ref={output} tabIndex={-1}><i aria-hidden="true" />{handover ? 'Handover' : 'Result'}</h3>
          <div className="sample-output-body">
            {!results && <p className="sample-placeholder">Tasks, a decision and a handover draft will appear here.</p>}
            {results && <div className="sample-results">
              {handover ? <div className="vgs-glass sample-handover"><pre>{handover}</pre><div className="sample-result-actions">
                <button type="button" onClick={() => void navigator.clipboard.writeText(handover).then(() => setCopied(true), () => setError('Copy failed. Select the handover text to copy it.'))}>{copied ? 'Copied' : 'Copy handover'}</button>
                <button type="button" onClick={() => { setHandover(''); setCopied(false); setEditing(true) }}>Edit results</button>
              </div></div> : example && !editing ? <>
                <div className="vgs-row"><span className="vgs-tag">Task</span><div><div className="vgs-rt">{results.tasks[0].title}</div><div className="vgs-rm">Tom · Due Friday</div></div></div>
                <div className="vgs-row vgs-dec"><span className="vgs-tag">Decision</span><div><div className="vgs-rt">{results.decisions[0].decision}</div><div className="vgs-rm">Why: {results.decisions[0].reason}</div></div></div>
                <div className="vgs-row sample-cover-row"><span className="vgs-tag">Handover</span><div><div className="vgs-rt">Tom’s work goes to Priya</div><div className="vgs-rm">What comes first: {results.tasks[1].title}</div></div></div>
                <div className="sample-result-actions"><button type="button" onClick={() => setHandover(generateDemoHandover(results))}>Open the handover</button><button type="button" onClick={() => setEditing(true)}>Edit results</button></div>
              </> : <>
                {results.tasks.map(task => <div className="vgs-row sample-edit-row" key={task.id}><span className="vgs-tag">Task</span><div className="sample-edit-fields">
                  <label>Task<input value={task.title} maxLength={200} onChange={event => editTask(task.id, 'title', event.target.value)} /></label>
                  <label>Details<textarea value={task.details} rows={2} onChange={event => editTask(task.id, 'details', event.target.value)} /></label>
                  <div className="sample-edit-pair"><label>Assigned person<input value={task.owner} onChange={event => editTask(task.id, 'owner', event.target.value)} placeholder="Not specified" /></label><label>Deadline<input type="date" value={task.due_date} onChange={event => editTask(task.id, 'due_date', event.target.value)} /></label></div>
                  <label>Notes<input value={task.notes} onChange={event => editTask(task.id, 'notes', event.target.value)} /></label>
                  <button type="button" className="sample-remove" onClick={() => remove('tasks', task.id)}>Remove task</button>
                </div></div>)}
                {results.decisions.map(decision => <div className="vgs-row vgs-dec sample-edit-row" key={decision.id}><span className="vgs-tag">Decision</span><div className="sample-edit-fields">
                  <label>Decision<input value={decision.decision} maxLength={200} onChange={event => editDecision(decision.id, 'decision', event.target.value)} /></label>
                  <label>Reason<textarea value={decision.reason} rows={2} onChange={event => editDecision(decision.id, 'reason', event.target.value)} /></label>
                  <div className="sample-edit-pair"><label>Decided by<input value={decision.owner} onChange={event => editDecision(decision.id, 'owner', event.target.value)} placeholder="Not specified" /></label><label>Date<input type="date" value={decision.date} onChange={event => editDecision(decision.id, 'date', event.target.value)} /></label></div>
                  <label>Notes<input value={decision.notes} onChange={event => editDecision(decision.id, 'notes', event.target.value)} /></label>
                  <button type="button" className="sample-remove" onClick={() => remove('decisions', decision.id)}>Remove decision</button>
                </div></div>)}
                {!results.tasks.length && !results.decisions.length && <p>No tasks or decisions found. Try adding more detail to the conversation.</p>}
                <button type="button" className="vh-button sample-generate" onClick={() => setHandover(generateDemoHandover(results))}>Generate handover</button>
              </>}
            </div>}
          </div>
        </div>
      </div>
      <div className="sample-after">
        <Link className="vh-button" to={signup} onClick={() => trackMarketing('cta_click', { location: 'hero' })}>{authenticated ? 'Go to workspace' : 'Start free'}</Link>
        {phase === 'done' && <button type="button" className="vh-button vh-ghost" onClick={tryAgain}>Try again</button>}
        {!authenticated && <p>Free for up to 3 people. Paid plans have a 14 day trial.</p>}
      </div>
    </div>
  </section>
}
