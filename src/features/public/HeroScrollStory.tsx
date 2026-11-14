import { Component, lazy, Suspense, useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'
import './hero-scroll-story.css'

const ExtractionScene = lazy(() => import('./HeroExtractionScene'))
const feedback = { stiffness: 280, damping: 28, mass: .7 }
const camera = { stiffness: 135, damping: 24, mass: 1 }
const chapters = [
  { title: 'Meetings. Captured.', caption: 'A chat about a revised quote. Tasks, owners and dates, found.', beat: .08 },
  { title: 'Reasons. Kept.', caption: 'The decision is saved with its reason: the supplier already confirmed the price.', beat: .57 },
  { title: 'Handovers. Ready.', caption: 'Ada is away. Maya sees what comes first, and why.', beat: .93 },
] as const
const reason = 'The supplier has already confirmed it.'
const messages = [
  ['Ada', 'Ben, please send the revised quote by Thursday 19 November.'],
  ['Ben', <span key="reason">I’ll send it. Let’s keep the current price because <mark>the supplier has already confirmed it.</mark></span>],
  ['Maya', 'I’ll update the client notes by Friday 20 November. Ada is away from Monday. I’ll cover the quote follow up.'],
] as const
const records = [
  ['Task', 'Send the revised quote', 'Ben · 19 November 2026'],
  ['Task', 'Update the client notes', 'Maya · 20 November 2026'],
  ['Decision', 'Keep the current price', <mark key="reason">{reason}</mark>],
] as const

class CanvasFallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

function usesWebGL() {
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if (device.connection?.saveData || (device.deviceMemory ?? 8) <= 4) return false
  if (matchMedia('(prefers-reduced-data: reduce)').matches || !window.WebGL2RenderingContext) return false
  try {
    const context = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!context) return false
    const debug = context.getExtension('WEBGL_debug_renderer_info')
    const renderer = debug ? String(context.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : ''
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return !/swiftshader|llvmpipe|software|lavapipe/i.test(renderer)
  } catch {
    return false
  }
}

function useStoryCanvas(reduced: boolean | null, visible: boolean) {
  const [allowed, setAllowed] = useState(false)
  useEffect(() => {
    if (reduced || !visible || allowed) return
    const check = () => setAllowed(usesWebGL())
    if (typeof window.requestIdleCallback === 'function') {
      const idle = window.requestIdleCallback(check)
      return () => window.cancelIdleCallback(idle)
    }
    const timer = window.setTimeout(check, 350)
    return () => window.clearTimeout(timer)
  }, [allowed, reduced, visible])
  return allowed && !reduced
}

function ChatBubble({ index, progress, lean }: { index: number; progress: MotionValue<number>; lean: MotionValue<number> }) {
  const [name, message] = messages[index]
  const x = useTransform(progress, [0, .16, .37], [0, 0, [38, 0, -38][index]])
  const y = useTransform(progress, [0, .15, .37], [0, 0, [62, 0, -62][index]])
  const z = useTransform(lean, value => value * (index === 1 ? 3 : 1))
  const scale = useTransform(progress, [.15, .37], [1, .73])
  const opacity = useTransform(progress, [0, .21, .35, .43], [1, 1, .11, 0])
  return <motion.li style={{ x, y, z, scale, opacity }}><b>{name}</b><span>{message}</span></motion.li>
}

function RecordCard({ index, progress, lean }: { index: number; progress: MotionValue<number>; lean: MotionValue<number> }) {
  const [kind, label, detail] = records[index]
  const reveal = .21 + index * .035
  const x = useTransform(progress, [reveal, .45, .66, .88], [[-60, -24, 66][index], [13, -12, 17][index], 0, [28, 0, -28][index]])
  const y = useTransform(progress, [reveal, .45, .68], [[33, 8, -42][index], [7, 0, -6][index], 0])
  const z = useTransform(progress, [reveal, .48, .68, .87], [-90, [12, 25, 42][index], 0, -100])
  const parallax = useTransform(() => z.get() + lean.get() * (index + 1))
  const opacity = useTransform(progress, [reveal, reveal + .14, .69, .87], [0, 1, 1, 0])
  return <motion.div className="vh-story-record" style={{ x, y, z: parallax, opacity }}>
    <dt>{kind}</dt><dd><strong>{label}</strong><span>{detail}</span></dd>
  </motion.div>
}

export function HeroScrollStory({ descriptions }: { descriptions: readonly string[] }) {
  const root = useRef<HTMLDivElement>(null)
  const sticky = useRef<HTMLDivElement>(null)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const id = useId()
  const [chapter, setChapter] = useState(0)
  const activeChapter = useRef(0)
  const [pin, setPin] = useState({ top: 82, height: 558 })
  const [visible, setVisible] = useState(false)
  const reduced = useReducedMotion()
  const canvas = useStoryCanvas(reduced, visible)
  const { scrollYProgress } = useScroll({ target: root, offset: [`start ${pin.top}px`, `end ${pin.top + pin.height}px`] })
  const progress = useSpring(scrollYProgress, camera)
  const pointerX = useSpring(0, feedback)
  const pointerY = useSpring(0, feedback)
  const lightX = useSpring(0, feedback)
  const lightY = useSpring(0, feedback)
  const pointerLight = useSpring(0, feedback)
  const chatHeadingOpacity = useTransform(progress, [.22, .38], [1, 0])
  const handoverOpacity = useTransform(progress, [.68, .89], [0, 1])
  const handoverY = useTransform(progress, [.67, .89], [55, 0])
  const handoverDepth = useTransform(progress, [.68, .83, 1], [-95, 20, 0])
  const handoverParallax = useTransform(() => handoverDepth.get() + pointerY.get() * 3)
  const unfold = useTransform(progress, [.67, .93], [-26, 0])
  const tokenX = useTransform(progress, [.77, .94], [-42, 0])
  const zoom = useTransform(progress, [0, .46, .74, 1], [1, .96, 1.04, 1])
  const ringOpacity = useTransform(progress, [0, .18, .35, .59, .79], [.24, .53, 1, .48, .17])
  const ringScale = useTransform(progress, [0, .22, .41, .72, 1], [.75, .94, 1.12, .86, .69])
  const threadOpacity = useTransform(progress, [0, .18, .29, .58, .68, .77], [.18, .52, 1, .8, .22, 0])
  const threadX = useTransform(progress, [.15, .37, .6], [-76, 0, -15])
  const threadY = useTransform(progress, [.15, .37, .62], [-5, 0, 105])

  useEffect(() => {
    const scene = sticky.current
    if (!scene) return
    const resize = new ResizeObserver(() => {
      const top = Number.parseFloat(getComputedStyle(scene).top) || 0
      const height = scene.offsetHeight
      setPin(previous => previous.top === top && previous.height === height ? previous : { top, height })
    })
    resize.observe(scene)
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(scene)
    return () => { observer.disconnect(); resize.disconnect() }
  }, [])

  useMotionValueEvent(scrollYProgress, 'change', value => {
    const next = value >= .74 ? 2 : value >= .32 ? 1 : 0
    if (!reduced && activeChapter.current !== next) {
      activeChapter.current = next
      setChapter(next)
    }
  })

  function choose(index: number) {
    if (reduced) {
      activeChapter.current = index
      setChapter(index)
      return
    }
    if (!root.current) return
    const box = root.current.getBoundingClientRect()
    window.scrollTo({ top: window.scrollY + box.top - pin.top + (box.height - pin.height) * chapters[index].beat, behavior: 'smooth' })
  }

  function moveChapter(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = new Map([['ArrowRight', (index + 1) % 3], ['ArrowLeft', (index + 2) % 3], ['Home', 0], ['End', 2]]).get(event.key)
    if (next === undefined) return
    event.preventDefault()
    tabs.current[next]?.focus({ preventScroll: true })
    choose(next)
  }

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - .5
    const y = (event.clientY - box.top) / box.height - .5
    pointerX.set(y * -8)
    pointerY.set(x * 12)
    lightX.set(x * box.width * .8)
    lightY.set(y * box.height * .8)
    pointerLight.set(.7)
  }

  function resetTilt() {
    for (const coordinate of [pointerX, pointerY, lightX, lightY, pointerLight]) coordinate.set(0)
  }

  return (
    <div className="vh-story vh-wrap" ref={root} data-chapter={chapter} data-visible={visible}>
      <div className="vh-story-sticky" ref={sticky}>
        <div className="vh-story-view" onPointerMove={tilt} onPointerLeave={resetTilt}>
          <div className="vh-story-grid" aria-hidden="true" />
          <motion.div className="vh-story-ring" style={{ opacity: ringOpacity, scale: ringScale }} aria-hidden="true" />
          {canvas && <CanvasFallback><Suspense fallback={null}><ExtractionScene progress={progress} visible={visible} /></Suspense></CanvasFallback>}
          <motion.div className="vh-story-light" style={{ x: lightX, y: lightY, opacity: pointerLight }} aria-hidden="true" />
          <motion.div className="vh-story-camera" style={{ rotateX: pointerX, rotateY: pointerY, scale: zoom }}>
            <motion.div className="vh-story-thread" aria-hidden="true" style={{ x: threadX, y: threadY, opacity: threadOpacity }} />
            <div className="vh-story-panel vh-story-chat" role="tabpanel" id={`${id}-panel-0`} aria-labelledby={`${id}-tab-0`} aria-describedby={`${id}-description-0`} aria-hidden={chapter !== 0} tabIndex={chapter === 0 ? 0 : -1}>
              <motion.h2 style={{ opacity: chatHeadingOpacity }}>Conversation</motion.h2>
              <ol>{messages.map(([name], index) => <ChatBubble key={name} index={index} progress={progress} lean={pointerY} />)}</ol>
            </div>
            <div className="vh-story-panel vh-story-reasons" role="tabpanel" id={`${id}-panel-1`} aria-labelledby={`${id}-tab-1`} aria-describedby={`${id}-description-1`} aria-hidden={chapter !== 1} tabIndex={chapter === 1 ? 0 : -1}>
              <h2>Tasks and decision</h2>
              <dl>{records.map(([,label], index) => <RecordCard key={label} index={index} progress={progress} lean={pointerY} />)}</dl>
            </div>
            <motion.div className="vh-story-panel vh-story-handover" role="tabpanel" id={`${id}-panel-2`} aria-labelledby={`${id}-tab-2`} aria-describedby={`${id}-description-2`} aria-hidden={chapter !== 2} tabIndex={chapter === 2 ? 0 : -1}
              style={{ opacity: handoverOpacity, y: handoverY, z: handoverParallax, rotateX: unfold }}>
              <h2>Handover</h2>
              <dl>
                <div><dt>Cover person</dt><dd><motion.strong className="vh-story-token" style={{ x: tokenX }}>Maya</motion.strong><span>Ada is away from Monday. Maya will follow up on the quote.</span></dd></div>
                <div><dt>What comes first</dt><dd><strong>Follow up on the revised quote.</strong><span>Keep the current price. {reason}</span></dd></div>
              </dl>
            </motion.div>
          </motion.div>
        </div>
        <div className="vh-story-tabs" role="tablist" aria-label="How it works">
          {chapters.map(({ title }, index) => <button key={title} type="button" role="tab" id={`${id}-tab-${index}`} ref={element => { tabs.current[index] = element }}
            aria-controls={`${id}-panel-${index}`} aria-selected={chapter === index} tabIndex={chapter === index ? 0 : -1} onClick={() => choose(index)} onKeyDown={event => moveChapter(event, index)}>{title}</button>)}
        </div>
        <div className="vh-story-caption">
          {chapters.map(({ caption }, index) => <p key={caption} data-current={chapter === index} aria-hidden={chapter !== index}>{caption}</p>)}
        </div>
        {descriptions.map((description, index) => <span key={description} id={`${id}-description-${index}`} hidden>{description}</span>)}
      </div>
    </div>
  )
}
