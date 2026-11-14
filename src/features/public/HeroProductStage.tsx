import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode, RefObject } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'
import './hero-product-stage.css'

const sceneSpring = { type: 'spring' as const, stiffness: 135, damping: 23, mass: 1 }
const feedbackSpring = { type: 'spring' as const, stiffness: 410, damping: 33, mass: .65 }
const driftSpring = { stiffness: 12, damping: 8, mass: 1.5 }
const labels = ['Conversation', 'Tasks and decision', 'Handover'] as const
const reason = 'The supplier has already confirmed it.'

const scenes = [
  <ol className="vh-stage-thread">
    <li><strong>Ada</strong><span>Ben, please send the revised quote by Thursday 19 November.</span></li>
    <li><strong>Ben</strong><span>I’ll send it. Let’s keep the current price because <mark data-reason="source">the supplier has already confirmed it.</mark></span></li>
    <li><strong>Maya</strong><span>I’ll update the client notes by Friday 20 November. Ada is away from Monday. I’ll cover the quote follow up.</span></li>
  </ol>,
  <dl className="vh-stage-records">
    <div><dt>Task</dt><dd><strong>Send the revised quote</strong><span>Ben · 19 November 2026</span></dd></div>
    <div><dt>Task</dt><dd><strong>Update the client notes</strong><span>Maya · 20 November 2026</span></dd></div>
    <div><dt>Decision</dt><dd><strong>Keep the current price</strong><mark data-reason="decision">{reason}</mark></dd></div>
  </dl>,
  <dl className="vh-stage-records">
    <div><dt>Cover person</dt><dd><strong>Maya</strong><span>Ada is away from Monday. Maya will follow up on the quote.</span></dd></div>
    <div><dt>What comes first</dt><dd><strong>Follow up on the revised quote.</strong><span>Keep the current price. {reason}</span></dd></div>
  </dl>,
]

export function useHeroProductStage() {
  const [active, setActive] = useState(0)
  const [cue, setCue] = useState<'idle' | 'source' | 'travel' | 'decision' | 'handover'>('idle')
  const [interacted, setInteracted] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [visible, setVisible] = useState(false)
  const [touch, setTouch] = useState(false)
  const [replay, setReplay] = useState(0)
  const id = useId()
  const stage = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const introPlayed = useRef(false)
  const interaction = useRef(false)
  const timer = useRef<number[]>([])

  const clear = () => { timer.current.forEach(clearTimeout); timer.current = [] }
  const select = (index: number) => {
    clear()
    interaction.current = true
    setInteracted(true)
    setActive(index)
    setCue(index === 0 ? 'source' : index === 1 ? 'decision' : 'handover')
    setReplay(value => value + 1)
  }
  const pause = () => {
    if (!interaction.current) {
      interaction.current = true
      clear()
      setInteracted(true)
      setCue('idle')
    }
  }

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarse = window.matchMedia('(pointer: coarse)')
    const sync = () => {
      setEnabled(!reduced.matches)
      setTouch(coarse.matches)
    }
    sync()
    reduced.addEventListener('change', sync)
    coarse.addEventListener('change', sync)
    return () => {
      reduced.removeEventListener('change', sync)
      coarse.removeEventListener('change', sync)
    }
  }, [])

  useEffect(() => {
    const node = stage.current
    if (!node) return
    let inView = true
    const sync = () => setVisible(inView && !document.hidden)
    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync() }, { threshold: .15 })
      : undefined
    observer?.observe(node)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => { observer?.disconnect(); document.removeEventListener('visibilitychange', sync) }
  }, [])

  useEffect(() => {
    if (!enabled || !visible || interacted) return
    if (!introPlayed.current) {
      setCue('source')
      timer.current = [
        window.setTimeout(() => setCue('travel'), 780),
        window.setTimeout(() => { setActive(1); setCue('decision') }, 1480),
        window.setTimeout(() => { setActive(2); setCue('handover') }, 2260),
        window.setTimeout(() => { introPlayed.current = true; setCue('idle') }, 3000),
      ]
    }
    const advance = window.setInterval(() => {
      setCue('idle')
      setActive(index => (index + 1) % labels.length)
    }, 6000)
    return () => { clear(); window.clearInterval(advance) }
  }, [enabled, visible, interacted])

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = ({ ArrowRight: (index + 1) % 3, ArrowLeft: (index + 2) % 3, Home: 0, End: 2 } as Record<string, number>)[event.key]
    if (next === undefined) return
    event.preventDefault()
    select(next)
    tabRefs.current[next]?.focus()
  }

  return { active, cue, enabled, visible, touch, replay, id, stage, tabRefs, select, pause, moveTab }
}

type StageState = ReturnType<typeof useHeroProductStage>

export function HeroProductTabs({ titles, state }: { titles: readonly string[]; state: StageState }) {
  return (
    <div className="vh-stage-tabs" role="tablist" aria-label="How it works" onFocus={state.pause}>
      {titles.map((title, index) => (
        <button key={title} ref={node => { state.tabRefs.current[index] = node }} type="button"
          role="tab" id={state.id + '-tab-' + index} aria-controls={state.id + '-panel-' + index}
          aria-selected={state.active === index} tabIndex={state.active === index ? 0 : -1}
          onClick={() => state.select(index)} onKeyDown={event => state.moveTab(event, index)}>
          {title}
        </button>
      ))}
    </div>
  )
}

function ProductCard({ index, state, spread, lean, children }: {
  index: number; state: StageState; spread: MotionValue<number>; lean: MotionValue<number>; children: ReactNode
}) {
  const depth = (index - state.active + 3) % 3
  const front = depth === 0
  const level = useSpring(depth, sceneSpring)
  useEffect(() => { if (state.enabled) level.set(depth); else level.jump(depth) }, [depth, level, state.enabled])
  const y = useTransform(() => -level.get() * (54 + spread.get() * 10))
  const x = useTransform(() => level.get() * (-5 + spread.get() * 9) + lean.get() * (1.8 - level.get() * .35))
  const z = useTransform(() => -level.get() * (48 + spread.get() * 29))
  const scale = useTransform(() => 1 - level.get() * .043)
  return (
    <motion.article className="vh-stage-card" data-depth={depth}
      style={state.enabled ? { x, y, z, scale } : undefined}
      id={state.id + '-panel-' + index} role="tabpanel" aria-labelledby={state.id + '-tab-' + index}
      aria-hidden={!front}>
      <h2 className="vh-stage-card-title">{labels[index]}</h2>
      <div className="vh-stage-card-body">{children}</div>
      <button className="vh-stage-pick" type="button" tabIndex={-1} aria-label={labels[index]} aria-hidden="true"
        onPointerDown={event => event.preventDefault()}
        onClick={() => { state.select(index); state.tabRefs.current[index]?.focus({ preventScroll: true }) }} />
    </motion.article>
  )
}

function useStageTransform(stage: RefObject<HTMLDivElement | null>, state: StageState) {
  const tiltX = useSpring(0, feedbackSpring)
  const tiltY = useSpring(0, feedbackSpring)
  const lightX = useSpring(0, feedbackSpring)
  const lightY = useSpring(0, feedbackSpring)
  const spread = useSpring(0, sceneSpring)
  const drift = useSpring(0, driftSpring)
  const rotateY = useTransform(() => tiltY.get() + drift.get() * (state.touch ? 2.8 : .65))
  const rotateX = useTransform(() => tiltX.get() + drift.get() * .8)
  const floatY = useTransform(drift, value => value * -4)

  useEffect(() => {
    if (!state.enabled || !state.visible) {
      for (const value of [tiltX, tiltY, lightX, lightY, spread, drift]) value.jump(0)
      return
    }
    const node = stage.current
    if (!node) return
    let frame = 0
    const update = () => {
      frame = 0
      const box = node.getBoundingClientRect()
      spread.set(Math.max(0, Math.min(1, (window.innerHeight * .38 - box.top) / (box.height * .75))))
    }
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update) }
    let direction = -1
    const float = window.setInterval(() => { direction *= -1; drift.set(direction) }, state.touch ? 4500 : 5200)
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.clearInterval(float)
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [stage, state.enabled, state.visible, state.touch, tiltX, tiltY, lightX, lightY, drift, spread])

  function pointer(event: PointerEvent<HTMLDivElement>) {
    if (!state.enabled || event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - .5
    const y = (event.clientY - box.top) / box.height - .5
    tiltX.set(-y * 9)
    tiltY.set(x * 12)
    lightX.set(x * box.width * .55)
    lightY.set(y * box.height * .48)
  }
  function reset() {
    for (const value of [tiltX, tiltY, lightX, lightY]) value.set(0)
  }
  return { rotateX, rotateY, floatY, lightX, lightY, spread, pointer, reset }
}

export function HeroProductStage({ state, descriptions }: { state: StageState; descriptions: readonly string[] }) {
  const transform = useStageTransform(state.stage, state)
  const lightOpacity = useMotionValue(0)
  const near = useSpring(lightOpacity, feedbackSpring)
  const [flight, setFlight] = useState<{ x: number; y: number; endX: number; endY: number } | null>(null)
  useEffect(() => {
    if (state.cue !== 'travel' || !state.enabled) return
    const node = state.stage.current
    const source = node?.querySelector('[data-reason="source"]')?.getBoundingClientRect()
    const decision = node?.querySelector('[data-reason="decision"]')?.getBoundingClientRect()
    if (!node || !source || !decision) return
    const box = node.getBoundingClientRect()
    setFlight({
      x: Math.max(12, source.left - box.left), y: source.top - box.top,
      endX: Math.max(12, decision.left - box.left), endY: decision.top - box.top,
    })
  }, [state.cue, state.enabled, state.stage])
  return (
    <div className="vh-hero-product vh-stage" ref={state.stage} data-cue={state.enabled ? state.cue : 'idle'}
      onPointerMove={event => { transform.pointer(event); if (state.enabled && event.pointerType === 'mouse') lightOpacity.set(.48) }}
      onPointerLeave={() => { transform.reset(); lightOpacity.set(0) }}>
      <p className="vh-stage-description">{descriptions[state.active]}</p>
      <motion.div className="vh-stage-deck"
        style={state.enabled ? { rotateX: transform.rotateX, rotateY: transform.rotateY, y: transform.floatY } : undefined}>
        {scenes.map((scene, index) => (
          <ProductCard key={labels[index]} index={index} state={state} spread={transform.spread} lean={transform.rotateY}>
            {scene}
          </ProductCard>
        ))}
      </motion.div>
      {state.enabled && state.cue === 'travel' && flight && (
        <motion.div className="vh-stage-flight" aria-hidden="true"
          initial={{ x: flight.x, y: flight.y, opacity: 1 }}
          animate={{ x: flight.endX, y: flight.endY, opacity: 0 }}
          transition={sceneSpring}>{reason}</motion.div>
      )}
      {state.enabled && state.cue !== 'idle' && state.cue !== 'travel' && (
        <motion.span key={state.cue + state.replay} className="vh-stage-cue" aria-hidden="true"
          initial={{ opacity: .8, scale: .97 }} animate={{ opacity: 0, scale: 1.05 }}
          transition={sceneSpring} />
      )}
      <motion.div className="vh-stage-light" aria-hidden="true" style={{ x: transform.lightX, y: transform.lightY, opacity: near }} />
    </div>
  )
}
