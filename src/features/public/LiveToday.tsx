import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, SetStateAction } from 'react'
import { useDemoPlayback } from './use-demo-playback'
import './live-today.css'

const consentLabel = 'Everyone has agreed to this recording'
const transcript = [
  ['Ada', 'Ben, please send the revised quote by Thursday.'],
  ['Ben', 'Let’s keep the current price. The supplier confirmed it.'],
  ['Maya', 'I’ll cover the quote follow up while Ada is away.'],
]
const tasks = [
  { title: 'Review the week', reason: 'Can wait', rank: 4 },
  { title: 'Update the client notes', reason: 'Due Friday', rank: 2 },
  { title: 'Book the supplier call', reason: 'Needed Monday', rank: 3 },
  { title: 'Follow up on the revised quote', reason: 'Price is confirmed', rank: 1 },
]
const ranked = [...tasks].sort((a, b) => a.rank - b.rank)
const records = ['Revised quote', 'Client notes', 'Price decision']
const allRecords = [true, true, true]
const pauseDuration = 15000

type Beat<T> = readonly [at: number, state: T]

function useLiveExample<T>(initial: T, beats: readonly Beat<T>[], duration: number) {
  const { ref, playing } = useDemoPlayback(.4)
  const [state, setState] = useState(initial)
  const [started, setStarted] = useState(false)
  const [pausedUntil, setPausedUntil] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  function clear() {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  function interact(update: SetStateAction<T>) {
    clear()
    setStarted(true)
    setPausedUntil(Date.now() + pauseDuration)
    setState(update)
  }

  useEffect(() => {
    if (!playing) return
    function cycle() {
      timers.current = beats.map(([at, state]) => setTimeout(() => {
        setStarted(true)
        setState(state)
      }, at))
      timers.current.push(setTimeout(cycle, duration))
    }
    const delay = Math.max(0, pausedUntil - Date.now())
    if (delay) timers.current = [setTimeout(cycle, delay)]
    else cycle()
    return clear
  }, [playing, pausedUntil, beats, duration])

  return { ref, playing, state, interact, started }
}

function Example({ children }: { children: ReactNode }) {
  return <><span className="live-example-tag">Example</span>{children}</>
}

type Recording = { consent: boolean; phase: 'ready' | 'recording' | 'done'; manual?: boolean }
const recordingDone: Recording = { consent: true, phase: 'done' }
const recordingBeats: Beat<Recording>[] = [
  [0, { consent: false, phase: 'ready' }],
  [700, { consent: true, phase: 'ready' }],
  [1600, { consent: true, phase: 'recording' }],
  [5200, recordingDone],
]

function RecordingClock({ running }: { running: boolean }) {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setSeconds(value => Math.min(9, value + 1)), 1000)
    return () => clearInterval(timer)
  }, [running])

  return <span className="live-timer" aria-hidden="true">{`00:0${seconds}`}</span>
}

function ListenExample() {
  const { ref, playing, state, interact, started } = useLiveExample(recordingDone, recordingBeats, 11600)
  const recording = state.phase === 'recording'
  return <div className="live-demo" ref={ref} data-started={started} data-recording={recording} data-playing={playing}>
    <Example>
      <label className="live-consent">
        <input type="checkbox" checked={state.consent} onChange={event => {
          const consent = event.currentTarget.checked
          interact({ consent, phase: !consent && recording ? 'done' : state.phase, manual: true })
        }} /><span aria-hidden="true" />{consentLabel}
      </label>
      <div className="live-record-row">
        <button type="button" className="vh-button live-record" disabled={!state.consent && !recording} onClick={() => {
          interact({ consent: state.consent, phase: recording ? 'done' : 'recording', manual: true })
        }}><i aria-hidden="true" />{recording ? 'Stop' : 'Start recording'}</button>
        <RecordingClock key={String(recording)} running={recording && (playing || Boolean(state.manual))} />
      </div>
      <div className="live-wave" aria-hidden="true">{Array.from({ length: 30 }, (_, index) => <i key={index} style={{ animationDelay: `${index * -.07}s` }} />)}</div>
      <div className="live-transcript" aria-live="polite" data-ready={state.phase === 'done'}>
        {transcript.map(([name, text]) => <div className="live-line" key={name} aria-hidden={state.phase !== 'done'}><b>{name}</b><span>{text}</span></div>)}
        <span className="vgs-sr">{state.phase === 'done' && 'Transcript ready'}</span>
      </div>
    </Example>
  </div>
}

const dayBeats: Beat<boolean>[] = [[0, false], [1400, true]]
function DayExample() {
  const { ref, state: planned, interact } = useLiveExample(true, dayBeats, 7800)
  const list = useRef<HTMLUListElement>(null)
  const layout = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const items = [...(list.current?.children ?? [])] as HTMLLIElement[]
    const previous = layout.current
    layout.current = new Map(items.map(item => [item.dataset.title!, item.offsetTop]))
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animations = items.flatMap(item => {
      const from = previous.get(item.dataset.title!)
      if (from === undefined || from === item.offsetTop) return []
      return [item.animate([{ transform: `translateY(${from - item.offsetTop}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.9,.3,1.1)' })]
    })
    return () => animations.forEach(animation => animation.cancel())
  }, [planned])

  return <div className="live-demo" ref={ref} data-planned={planned}>
    <Example>
      <ul className="live-tasks" ref={list}>
        {(planned ? ranked : tasks).map(({ title, reason }, index) => <li key={title} data-title={title} className="live-task">
          <span className="live-rank">{index + 1}</span><span>{title}</span><span className="live-why">{reason}</span>
        </li>)}
      </ul>
      <button type="button" className="vh-button" onClick={() => interact(value => !value)}>{planned ? 'Start again' : 'Plan my day'}</button>
    </Example>
  </div>
}

const coverBeats: Beat<boolean>[] = [[0, false], [2800, true]]
function CoverExample() {
  const { ref, state: back, interact, started } = useLiveExample(false, coverBeats, 7800)
  return <div className="live-demo" ref={ref} data-started={started}>
    <Example>
      <div className="live-status" role="group" aria-label="Owner status">
        <button type="button" aria-pressed={!back} onClick={() => interact(false)}>Away</button>
        <button type="button" aria-pressed={back} onClick={() => interact(true)}>Back</button>
      </div>
      <div className="live-cover-options">
        {[false, true].map(returned => <div className="live-cover" key={String(returned)} data-current={returned === back}>
          <div className="live-banner" data-back={returned}>{returned ? 'Ada is back' : 'Ada is away from Monday'}</div>
          <div className="live-person"><span className={`vgs-av ${returned ? 'vgs-ada' : 'vgs-maya'}`} aria-hidden="true">{returned ? 'A' : 'M'}</span><div><b>{returned ? 'Ada' : 'Maya'}</b><span>{returned ? 'Takes the work back' : 'Covers Ada’s work'}</span></div></div>
          <div className="live-sheet-label">{returned ? 'Handed back' : 'What comes first'}</div>
          <strong>Follow up on the revised quote.</strong>
        </div>)}
      </div>
    </Example>
  </div>
}

type Handover = { include: boolean[]; prepared: boolean }
const readyHandover: Handover = { include: allRecords, prepared: true }
const handoverBeats: Beat<Handover>[] = [
  [0, { include: allRecords, prepared: false }],
  [1000, { include: [true, false, true], prepared: false }],
  [1700, { include: allRecords, prepared: false }],
  [2300, readyHandover],
]
const sheet = [
  ['Summary', [['Ada is away from Monday. Maya covers the client work.', -1]]],
  ['Priorities', [['Follow up on the revised quote.', 0]]],
  ['Tasks', [['Send the revised quote. Ben, Thursday 19 November.', 0], ['Update the client notes. Maya, Friday 20 November.', 1]]],
  ['Decisions', [['Keep the current price. The supplier has already confirmed it.', 2]]],
] as const

function HandoverExample() {
  const { ref, state, interact, started } = useLiveExample(readyHandover, handoverBeats, 9700)
  const [revision, setRevision] = useState(0)
  return <div className="live-demo" ref={ref} data-started={started}>
    <Example>
      <div className="live-records" role="group" aria-label="Records to include">
        {records.map((record, index) => <button key={record} type="button" aria-pressed={state.include[index]} onClick={() => {
          interact(value => ({ ...value, include: value.include.map((checked, i) => i === index ? !checked : checked) }))
        }}>{record}</button>)}
      </div>
      <div className="live-sheet" aria-live="polite" data-prepared={state.prepared}>
        {sheet.map(([label, lines]) => <div className="live-sheet-section" key={label}>
          <div className="live-sheet-label">{label}</div>
          {lines.map(([text, index]) => <div className="live-sheet-line" key={text}>
            <span className="live-sheet-text" key={revision} data-included={state.prepared && (index < 0 || state.include[index])}>{text}</span>
            <span className="live-skeleton" aria-hidden="true" />
          </div>)}
        </div>)}
      </div>
      <button type="button" className="vh-button live-prepare" onClick={() => {
        interact(value => ({ ...value, prepared: true }))
        setRevision(value => value + 1)
      }}>Prepare handover</button>
    </Example>
  </div>
}

const features = [
  ['Listen', 'Confirm everyone has agreed before recording with your microphone. Review the transcript before asking Vimbre to draft tasks and decisions.', ListenExample],
  ['My day', 'Review your priorities for the day and see why each one matters.', DayExample],
  ['Cover', 'Once a handover is approved, the cover person sees what comes first. The owner can take work back on return.', CoverExample],
  ['Handovers', 'Prepare a handover for leave, an exit or a sudden absence using the records you select.', HandoverExample],
] as const

export function LiveToday() {
  return <section className="vh-section live-today" aria-labelledby="live-title">
    <div className="vh-wrap">
      <h2 id="live-title">Live today: listen, plan, cover, hand over.</h2>
      <div className="live-bento">
        <div className="live-backdrop" aria-hidden="true"><span className="vgs-blob" /><span className="vgs-blob" /><span className="vgs-blob" /></div>
        {features.map(([title, description, Demo]) => <article className="live-card vgs-glass" key={title}>
          <h3>{title}</h3><p>{description}</p><Demo />
        </article>)}
      </div>
    </div>
  </section>
}
