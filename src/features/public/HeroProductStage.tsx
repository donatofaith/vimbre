import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { motion, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'
import './hero-product-stage.css'

const sceneSpring = { type: 'spring' as const, stiffness: 135, damping: 23, mass: 1 }
const feedbackSpring = { type: 'spring' as const, stiffness: 410, damping: 33, mass: .65 }
const driftSpring = { stiffness: 12, damping: 8, mass: 1.5 }
const labels = ['Conversation', 'Tasks and decision', 'Handover'] as const
const reason = 'The supplier has already confirmed it.'
const sceneCues = ['source', 'decision', 'handover'] as const

const scenes = [
  <ol key="conversation" className="vh-stage-thread">
    <li><strong>Ada</strong><span>Ben, please send the revised quote by Thursday 19 November.</span></li>
    <li><strong>Ben</strong><span>I’ll send it. Let’s keep the current price because <mark data-reason="source">the supplier has already confirmed it.<i className="vh-stage-highlight" aria-hidden="true" /></mark></span></li>
    <li><strong>Maya</strong><span>I’ll update the client notes by Friday 20 November. Ada is away from Monday. I’ll cover the quote follow up.</span></li>
  </ol>,
  <dl key="decision" className="vh-stage-records">
    <div><dt>Task</dt><dd><strong>Send the revised quote</strong><span>Ben · 19 November 2026</span></dd></div>
    <div><dt>Task</dt><dd><strong>Update the client notes</strong><span>Maya · 20 November 2026</span></dd></div>
    <div><dt>Decision</dt><dd><strong>Keep the current price</strong><mark data-reason="decision">{reason}<i className="vh-stage-highlight" aria-hidden="true" /></mark></dd></div>
  </dl>,
  <dl key="handover" className="vh-stage-records">
    <div><dt>Cover person</dt><dd><strong><mark data-reason="handover">Maya<i className="vh-stage-highlight" aria-hidden="true" /></mark></strong><span>Ada is away from Monday. Maya will follow up on the quote.</span></dd></div>
    <div><dt>What comes first</dt><dd><strong>Follow up on the revised quote.</strong><span>Keep the current price. {reason}</span></dd></div>
  </dl>,
]

export function useHeroProductStage() {
  const [active, setActive] = useState(0)
  const [cue, setCue] = useState<(typeof sceneCues)[number] | null>(null)
  const [enabled, setEnabled] = useState(false)
  const [visible, setVisible] = useState(false)
  const [touch, setTouch] = useState(false)
  const [replay, setReplay] = useState(0)
  const id = useId()
  const stage = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  function select(index: number) {
    setActive(index)
    setCue(sceneCues[index])
    setReplay(value => value + 1)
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

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = ({ ArrowRight: (index + 1) % 3, ArrowLeft: (index + 2) % 3, Home: 0, End: 2 } as Record<string, number>)[event.key]
    if (next === undefined) return
    event.preventDefault()
    select(next)
    tabRefs.current[next]?.focus()
  }

  return { active, cue, enabled, visible, touch, replay, id, stage, tabRefs, select, moveTab }
}

type StageState = ReturnType<typeof useHeroProductStage>

export function HeroProductTabs({ titles, state }: { titles: readonly string[]; state: StageState }) {
  return (
    <div className="vh-stage-tabs" role="tablist" aria-label="How it works">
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

function ProductCard({ index, state, lean, children }: {
  index: number; state: StageState; lean: MotionValue<number>; children: ReactNode
}) {
  const depth = (index - state.active + 3) % 3
  const front = depth === 0
  const level = useSpring(depth, sceneSpring)
  useEffect(() => { if (state.enabled) level.set(depth); else level.jump(depth) }, [depth, level, state.enabled])
  const y = useTransform(() => -level.get() * 46)
  const x = useTransform(() => level.get() * (7 + level.get() * 3) + lean.get() * (1.8 - level.get() * .35))
  const z = useTransform(() => -level.get() * 58)
  const scale = useTransform(() => 1 - level.get() * .054)
  const rotateZ = useTransform(() => -level.get() * 2.2)
  return (
    <motion.article className="vh-stage-card" data-depth={depth}
      style={state.enabled ? { x, y, z, scale, rotateZ } : undefined}
      id={state.id + '-panel-' + index} role="tabpanel" aria-labelledby={state.id + '-tab-' + index}
      aria-hidden={!front} tabIndex={front ? 0 : -1}>
      <h2 className="vh-stage-card-title">{labels[index]}</h2>
      <div className="vh-stage-card-body">{children}</div>
      <button className="vh-stage-pick" type="button" tabIndex={-1} aria-label={labels[index]} aria-hidden="true"
        onPointerDown={event => event.preventDefault()}
        onClick={() => { state.select(index); state.tabRefs.current[index]?.focus({ preventScroll: true }) }} />
    </motion.article>
  )
}

function useStageTransform(state: StageState) {
  const tiltX = useSpring(0, feedbackSpring)
  const tiltY = useSpring(0, feedbackSpring)
  const lightX = useSpring(0, feedbackSpring)
  const lightY = useSpring(0, feedbackSpring)
  const drift = useSpring(0, driftSpring)
  const rotateY = useTransform(() => tiltY.get() + drift.get() * (state.touch ? 2.8 : .65))
  const rotateX = useTransform(() => tiltX.get() + drift.get() * .8)
  const floatY = useTransform(drift, value => value * -4)

  useEffect(() => {
    if (!state.enabled || !state.visible) {
      for (const value of [tiltX, tiltY, lightX, lightY, drift]) value.jump(0)
      return
    }
    let direction = -1
    const float = window.setInterval(() => { direction *= -1; drift.set(direction) }, state.touch ? 4500 : 5200)
    return () => window.clearInterval(float)
  }, [state.enabled, state.visible, state.touch, tiltX, tiltY, lightX, lightY, drift])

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
  return { rotateX, rotateY, floatY, lightX, lightY, pointer, reset }
}

export function HeroProductStage({ state, descriptions }: { state: StageState; descriptions: readonly string[] }) {
  const transform = useStageTransform(state)
  const lightOpacity = useSpring(0, feedbackSpring)
  useEffect(() => {
    if (!state.enabled || !state.visible || !state.cue) return
    const highlight = state.stage.current?.querySelector<HTMLElement>(
      `[data-reason="${state.cue}"] .vh-stage-highlight`,
    )
    if (!highlight) return
    const pulse = highlight.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], {
      duration: 720, easing: 'cubic-bezier(.22, 1, .36, 1)',
    })
    return () => pulse.cancel()
  }, [state.cue, state.enabled, state.visible, state.replay, state.stage])

  return (
    <div className="vh-hero-product vh-stage" ref={state.stage}
      onPointerMove={event => { transform.pointer(event); if (state.enabled && event.pointerType === 'mouse') lightOpacity.set(.48) }}
      onPointerLeave={() => { transform.reset(); lightOpacity.set(0) }}>
      <div className="vh-stage-surface" aria-hidden="true" />
      <p className="vh-stage-description">{descriptions[state.active]}</p>
      <motion.div className="vh-stage-deck"
        style={state.enabled ? { rotateX: transform.rotateX, rotateY: transform.rotateY, y: transform.floatY } : undefined}>
        {scenes.map((scene, index) => (
          <ProductCard key={labels[index]} index={index} state={state} lean={transform.rotateY}>
            {scene}
          </ProductCard>
        ))}
      </motion.div>
      <motion.div className="vh-stage-light" aria-hidden="true" style={{ x: transform.lightX, y: transform.lightY, opacity: lightOpacity }} />
    </div>
  )
}
