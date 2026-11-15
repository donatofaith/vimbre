import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import './hero-glass-stage.css'

const chapters = [
  { label: 'Capture', caption: 'A conversation, turned into tasks with owners and dates.', start: 0, end: 2.6 },
  { label: 'Reason', caption: 'The decision is saved with its reason.', start: 2.4, end: 4.5 },
  { label: 'Handover', caption: 'Someone’s away? The handover shows what comes first, and why.', start: 4.4, end: 6.3 },
]
const industries = [
  {
    n: 'Agencies',
    m1: 'Ben, please send the revised proposal to the client by Thursday 19 November.',
    m2: 'On it. Let’s keep the agreed retainer because',
    why: 'the client already approved the scope.',
    m3: 'I’ll update the project brief by Friday 20 November. Ada is away from Monday. I’ll cover the client.',
    r1: 'Send the revised proposal',
    r2: 'Update the project brief',
    dec: 'Keep the agreed retainer',
    cv: 'Ada is away from Monday. Maya will look after the client.',
    wct: 'Follow up on the revised proposal.',
  },
  {
    n: 'Consulting',
    m1: 'Ben, please send the revised scope to the client by Thursday 19 November.',
    m2: 'On it. Let’s keep the fixed fee because',
    why: 'the client signed off the deliverables.',
    m3: 'I’ll update the engagement plan by Friday 20 November. Ada is away from Monday. I’ll cover the client.',
    r1: 'Send the revised scope',
    r2: 'Update the engagement plan',
    dec: 'Keep the fixed fee',
    cv: 'Ada is away from Monday. Maya will look after the engagement.',
    wct: 'Follow up on the revised scope.',
  },
  {
    n: 'Tech',
    m1: 'Ben, please ship the fix to production by Thursday 19 November.',
    m2: 'On it. Let’s keep the old API version live because',
    why: 'two customers still depend on it.',
    m3: 'I’ll update the release notes by Friday 20 November. Ada is away from Monday. I’ll cover the rollout.',
    r1: 'Ship the fix to production',
    r2: 'Update the release notes',
    dec: 'Keep the old API version live',
    cv: 'Ada is away from Monday. Maya will run the rollout.',
    wct: 'Check the fix is live.',
  },
  {
    n: 'Recruitment',
    m1: 'Ben, please send the shortlist to the client by Thursday 19 November.',
    m2: 'On it. Let’s keep the agreed salary range because',
    why: 'the client has already approved the budget.',
    m3: 'I’ll book the interviews by Friday 20 November. Ada is away from Monday. I’ll cover the candidates.',
    r1: 'Send the shortlist to the client',
    r2: 'Book the interviews',
    dec: 'Keep the agreed salary range',
    cv: 'Ada is away from Monday. Maya will look after the candidates.',
    wct: 'Follow up on the shortlist.',
  },
  {
    n: 'Real Estate',
    m1: 'Ben, please send the revised offer to the seller by Thursday 19 November.',
    m2: 'On it. Let’s hold the offer price because',
    why: 'the survey came back clean.',
    m3: 'I’ll book the second viewing by Friday 20 November. Ada is away from Monday. I’ll cover the buyers.',
    r1: 'Send the revised offer',
    r2: 'Book the second viewing',
    dec: 'Hold the offer price',
    cv: 'Ada is away from Monday. Maya will look after the buyers.',
    wct: 'Follow up on the revised offer.',
  },
  {
    n: 'Non-profits',
    m1: 'Ben, please send the grant report to the funder by Thursday 19 November.',
    m2: 'On it. Let’s keep the same reporting format because',
    why: 'the funder already approved it.',
    m3: 'I’ll update the volunteer rota by Friday 20 November. Ada is away from Monday. I’ll cover the funder.',
    r1: 'Send the grant report',
    r2: 'Update the volunteer rota',
    dec: 'Keep the reporting format',
    cv: 'Ada is away from Monday. Maya will look after the funder.',
    wct: 'Follow up on the grant report.',
  },
  {
    n: 'Individuals',
    m1: 'Ben, please send back the signed contract by Thursday 19 November.',
    m2: 'Done. Let’s keep the current rate because',
    why: 'the project scope hasn’t changed.',
    m3: 'I’ll update the invoice by Friday 20 November. Ada is away from Monday. I’ll cover her inbox.',
    r1: 'Return the signed contract',
    r2: 'Update the invoice',
    dec: 'Keep the current rate',
    cv: 'Ada is away from Monday. Maya will cover her inbox.',
    wct: 'Check the signed contract.',
  }
]
const titles = ['Conversation', 'Tasks and decision', 'Handover']
const END = 9
const EXIT = 8
const TAU = Math.PI * 2
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const segment = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const easeOut = (p: number) => 1 - (1 - p) ** 3
const easeInOut = (p: number) => p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2
const overshoot = (p: number) => 1 + 2.35 * (p - 1) ** 3 + 1.35 * (p - 1) ** 2
const entrances = [[0, 1.1], [2.6, 3.5], [4.5, 5.4]]
const beats = [
  [.5, .9], [.9, 1.3], [1.3, 1.7], [3.2, 3.55], [3.4, 3.75], [3.7, 4.1],
  [5, 5.25], [5.1, 5.45], [5.45, 5.7], [5.55, 5.95],
]
const poses = [
  { x: -500, y: -20, z: -120, ry: 17, rx: 4, rz: -1, amp: 9, phase: 0, offset: -60 },
  { x: 10, y: -125, z: 0, ry: 9, rx: 3, rz: 0, amp: 8, phase: .25, offset: 40 },
  { x: 500, y: 85, z: 120, ry: 3, rx: 2, rz: 1, amp: 10, phase: .5, offset: 80 },
]
const blobs = [
  { width: 760, height: 620, left: 120, top: 60, color: '#2f80ed', opacity: .62, dx: 60, dy: 40, speed: 1, phase: 0 },
  { width: 640, height: 560, left: 820, top: 240, color: '#5ac8fa', opacity: .58, dx: -70, dy: 50, speed: 1, phase: .3 },
  { width: 560, height: 520, left: 560, top: -80, color: '#7c5cff', opacity: .42, dx: 50, dy: -40, speed: 2, phase: .5 },
  { width: 420, height: 360, left: 1100, top: 60, color: '#ffb88c', opacity: .5, dx: -40, dy: 60, speed: 1, phase: .7 },
  { width: 520, height: 420, left: 260, top: 520, color: '#8fd3ff', opacity: .55, dx: 80, dy: -50, speed: 2, phase: .15 },
]
const dots = (() => {
  let seed = 7
  const random = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
  return Array.from({ length: 22 }, (_, i) => {
    const size = 2 * (3 + random() * 8)
    return {
      size, color: ['#2f80ed', '#5ac8fa', '#fff', '#7c5cff'][i % 4], opacity: .35 + random() * .4,
      blur: i % 3 ? 2 : 0, z: i % 5 ? 1 : 30, x: random() * 1500 + 50, y: random() * 800 + 50,
      ax: 10 + random() * 26, ay: 10 + random() * 26, speed: 1 + i % 2, phase: random(),
    }
  })
})()

function timeline(t: number) {
  return {
    cards: entrances.map(([a, b]) => segment(t, a, b)),
    exit: easeInOut(segment(t, EXIT, END)),
    details: beats.map(([a, b], i) => (i >= 3 && i <= 5 ? overshoot : easeOut)(segment(t, a, b))),
    highlights: [easeOut(segment(t, 1.9, 2.6)), easeOut(segment(t, 4, 4.5))],
    threads: [[2.4, 3.4], [4.3, 5.3]].map(([a, b]) => ({
      progress: easeInOut(segment(t, a, b)), ring: segment(t, b, b + .55),
    })),
  }
}

type Point = { x: number; y: number }
type Playhead = { t: number; mode: 'auto' | 'seek' | 'play' | 'hold'; selected: number; idleAt: number; industry: number; swap: number | null; manualSwap: boolean; fade: number }
type Pointer = { x: number; y: number; targetX: number; targetY: number; fine: boolean; hover: number; hovered: number[] }
const initialPlayhead = (): Playhead => ({ t: 0, mode: 'auto', selected: 0, idleAt: 0, industry: 0, swap: null, manualSwap: false, fade: 1 })

function cardPose(i: number, data: ReturnType<typeof timeline>, width: number, seconds: number, pointer: Pointer) {
  const card = poses[i]
  const progress = data.cards[i]
  const entry = overshoot(progress)
  const out = data.exit
  const hover = pointer.hovered[i]
  const float = Math.sin(TAU * (seconds / (i === 1 ? 4.5 : 8) + card.phase)) * card.amp * (pointer.fine ? 1 : 1.6)
  const opacity = clamp(progress * 2.2) * (1 - out)
  if (width < 1100) {
    const depth = data.cards.slice(i + 1).reduce((a, b) => a + b, 0)
    const y = -depth * (width < 600 ? 40 : 48) + (1 - entry) * 60 + float * .6 + out * 40
    const scale = (1 - .055 * depth) * (.94 + .06 * entry) * (1 - .03 * out) * (1 + .02 * hover)
    return {
      transform: `translate(-50%,-50%) translate3d(${pointer.x * (8 + i * 4)}px,${y + (width < 600 ? 26 : 20) - hover * 5}px,${-depth * 60}px) rotateX(${depth * 2 - pointer.y * 2}deg) rotateY(${pointer.x * 3}deg) scale(${scale})`,
      opacity: opacity * (1 - .34 * Math.min(depth, 2)),
    }
  }
  const parallax = (card.z + 420) / 420
  const x = card.x + pointer.x * 46 * parallax + (1 - entry) * card.offset
  const y = card.y + pointer.y * 22 * parallax + float + (1 - entry) * 70 + out * 52
  const scale = (.9 + .1 * entry) * (1 - .03 * out) * (1 + .035 * hover)
  return {
    transform: `translate(-50%,-50%) translate3d(${x * .95}px,${y * .95}px,${card.z * (.6 + .4 * entry) + hover * 50}px) rotateY(${card.ry - pointer.x * 5 * parallax + (1 - entry) * 14 - hover * 3}deg) rotateX(${card.rx - pointer.y * 3.2}deg) rotateZ(${card.rz}deg) scale(${scale * .95})`,
    opacity,
  }
}

function drawThread(path: SVGPathElement, orb: SVGCircleElement, ring: SVGCircleElement, a: Point, b: Point,
  { progress, ring: pulse }: ReturnType<typeof timeline>['threads'][number], exit: number) {
  const dx = (b.x - a.x) * .55
  const u = 1 - progress
  path.setAttribute('d', `M${a.x},${a.y} C${a.x + dx},${a.y} ${b.x - dx},${b.y} ${b.x},${b.y}`)
  path.style.strokeDashoffset = String(1 - progress)
  path.style.opacity = String(progress > 0 ? 1 - exit : 0)
  orb.setAttribute('cx', String(u ** 3 * a.x + 3 * u ** 2 * progress * (a.x + dx) + 3 * u * progress ** 2 * (b.x - dx) + progress ** 3 * b.x))
  orb.setAttribute('cy', String(a.y + (b.y - a.y) * (3 * progress ** 2 - 2 * progress ** 3)))
  orb.style.opacity = String(progress > 0 && progress < 1 ? 1 - exit : 0)
  ring.setAttribute('cx', String(b.x))
  ring.setAttribute('cy', String(b.y))
  ring.setAttribute('r', String(10 + pulse * 52))
  ring.style.opacity = String(pulse > 0 && pulse < 1 ? (1 - pulse) * .8 * (1 - exit) : 0)
}

export function HeroGlassStage() {
  const id = useId()
  const frameRef = useRef<HTMLDivElement>(null)
  const tabsRef = useRef<HTMLDivElement>(null)
  const [industry, setIndustry] = useState(0)
  const [active, setActive] = useState(0)
  const [staticSelection, setStaticSelection] = useState(false)
  const activeRef = useRef(0)
  const head = useRef(initialPlayhead())
  const request = useRef<(() => void) | null>(null)
  const reduced = useRef(false)
  const pointer = useRef<Pointer>({ x: 0, y: 0, targetX: 0, targetY: 0, fine: false, hover: -1, hovered: [0, 0, 0] })

  // Scroll only the tab row, including when auto-play changes the selection.
  useEffect(() => {
    const tabs = tabsRef.current
    const selected = tabs?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!tabs || !selected) return
    const buttons = tabs.querySelectorAll('button')
    const edges = [buttons[0], buttons[buttons.length - 1]]
    function center(behavior: ScrollBehavior) {
      if (!tabs || !selected || !window.matchMedia('(width < 600px)').matches) return
      const row = tabs.getBoundingClientRect()
      tabs.style.setProperty('--start-space', `${(row.width - edges[0].offsetWidth) / 2 - 24}px`)
      tabs.style.setProperty('--end-space', `${(row.width - edges[1].offsetWidth) / 2 - 24}px`)
      const tab = selected.getBoundingClientRect()
      tabs.scrollTo({ left: tabs.scrollLeft + tab.left - row.left - (row.width - tab.width) / 2, behavior })
    }
    center(reduced.current || head.current.t === 0 && industry === 0 ? 'instant' : 'smooth')
    const sizes = () => [tabs.clientWidth, ...edges.map(edge => edge.offsetWidth)].join(',')
    let previous = sizes()
    const observer = new ResizeObserver(() => {
      const next = sizes()
      if (next === previous) return
      previous = next
      center('instant')
    })
    for (const node of [tabs, ...edges]) observer.observe(node)
    return () => observer.disconnect()
  }, [industry])

  function pickIndustry(index: number, now: number) {
    const playback = head.current
    playback.idleAt = now + 14000
    if (reduced.current) {
      playback.industry = index
      playback.swap = null
      playback.fade = 1
      playback.t = chapters[2].end
      playback.mode = 'hold'
      setIndustry(index)
      setActive(2)
      setStaticSelection(false)
      return
    }
    playback.swap = index
    playback.manualSwap = true
    request.current?.()
  }

  function choose(index: number, now: number) {
    activeRef.current = index
    setActive(index)
    const playback = head.current
    playback.swap = null
    const start = chapters[index].start
    playback.selected = index
    playback.idleAt = now + 14000
    if (reduced.current) {
      setStaticSelection(true)
      playback.t = chapters[2].end
      playback.mode = 'hold'
      return
    }
    if (playback.t >= EXIT) {
      playback.t = Math.max(0, start - .01)
      playback.mode = 'play'
    } else {
      playback.mode = Math.abs(playback.t - start) < .02 ? 'play' : 'seek'
    }
    request.current?.()
  }

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const root = frame.parentElement!
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fine = window.matchMedia('(pointer: fine)')
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
    let lite = false
    let width = frame.clientWidth
    let visible = false
    let animation = 0
    let last: number | null = null
    let elapsed = 0
    let slowFrames = 0
    let lastThreadPaint = -Infinity
    const cards = [...frame.querySelectorAll<HTMLElement>('.vgs-card')]
    const buttons = cards.map(card => card.querySelector('button')!)
    const details = [...frame.querySelectorAll<HTMLElement>('[data-beat]')]
    const highlights = [...frame.querySelectorAll<HTMLElement>('.vgs-hl')]
    const blobElements = [...frame.querySelectorAll<HTMLElement>('.vgs-blob')]
    const dotElements = [...frame.querySelectorAll<HTMLElement>('.vgs-dot')]
    const paths = [...frame.querySelectorAll<SVGPathElement>('.vgs-line')]
    const orbs = [...frame.querySelectorAll<SVGCircleElement>('.vgs-orb')]
    const rings = [...frame.querySelectorAll<SVGCircleElement>('.vgs-ring')]
    const scene = frame.querySelector<HTMLElement>('.vgs-scene')!
    const decision = details[5]
    const maya = frame.querySelector<HTMLElement>('[data-card="2"] .vgs-maya')!

    function render(t: number) {
      const fade = head.current.fade
      const data = timeline(t)
      const sw = elapsed / 1000
      const ptr = pointer.current
      ptr.x += (ptr.targetX - ptr.x) * .08
      ptr.y += (ptr.targetY - ptr.y) * .08
      if (!lite) {
        blobElements.forEach((element, i) => {
          const { dx, dy, speed, phase } = blobs[i]
          const angle = TAU * (sw / 16 * speed + phase)
          element.style.transform = `translate(${Math.sin(angle) * dx * 1.6 + ptr.x * 30}px,${Math.cos(angle) * dy * 1.6 + ptr.y * 20}px)`
        })
        if (width >= 1100) dotElements.forEach((element, i) => {
          const { x, y, ax, ay, speed, phase, z } = dots[i]
          const angle = TAU * (sw / 12 * speed + phase)
          element.style.transform = `translate(${x + Math.sin(angle) * ax + ptr.x * (z > 5 ? 40 : 12)}px,${y + Math.cos(angle) * ay}px)`
        })
      }
      cards.forEach((card, i) => {
        ptr.hovered[i] += ((ptr.hover === i ? 1 : 0) - ptr.hovered[i]) * .14
        const pose = cardPose(i, data, width, sw, ptr)
        const focused = card.contains(document.activeElement)
        card.style.transform = pose.transform
        card.style.opacity = String(focused ? Math.max(.85, pose.opacity) * fade : pose.opacity * fade)
        card.style.zIndex = String(ptr.hover === i ? 15 : 10 + i)
        card.style.setProperty('--sx', `${150 - clamp(((sw + i * 1.1) % 9) / 1.6) * 200}%`)
        card.style.setProperty('--mo', String(ptr.hovered[i]))
        const button = buttons[i]
        const ready = data.cards[i] > .5 && pose.opacity > .08
        button.style.pointerEvents = ready || focused ? 'auto' : 'none'
        button.tabIndex = ready || focused ? 0 : -1
      })
      details.forEach((element, i) => {
        const p = data.details[i]
        const record = i >= 3 && i <= 5
        element.style.opacity = String(record ? clamp(p * 1.4) : p)
        element.style.transform = record ? `translateX(${(1 - p) * -28}px) scale(${.96 + .04 * p})` : `translateY(${(1 - p) * (i < 3 ? 16 : 14)}px)`
      })
      highlights.forEach((element, i) => element.style.setProperty('--highlight', String(data.highlights[i])))
      if (width < 1100) return
      if (t < 2.4) {
        for (const node of [...paths, ...orbs, ...rings]) node.style.opacity = '0'
        return
      }
      if (elapsed - lastThreadPaint < 28) return
      lastThreadPaint = elapsed
      const scale = width / 1600
      const sceneBox = scene.getBoundingClientRect()
      const lastLine = Array.from(highlights[0].getClientRects()).at(-1)
      if (!lastLine) return
      const dr = decision.getBoundingClientRect()
      const cover = maya.getBoundingClientRect()
      const point = (x: number, y: number) => ({ x: (x - sceneBox.left) / scale, y: (y - sceneBox.top) / scale })
      drawThread(paths[0], orbs[0], rings[0], point(lastLine.right - 8 * scale, lastLine.top + lastLine.height / 2),
        point(dr.left + 6 * scale, dr.top + dr.height / 2), data.threads[0], 1 - (1 - data.exit) * fade)
      drawThread(paths[1], orbs[1], rings[1], point(dr.right - 6 * scale, dr.bottom - 8 * scale),
        point(cover.left + 4 * scale, cover.top + cover.height / 2), data.threads[1], 1 - (1 - data.exit) * fade)
    }

    function tick(now: number) {
      animation = 0
      const gap = last === null ? 0 : now - last
      const dt = Math.min(.05, gap / 1000)
      slowFrames = gap > 34 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
      if (!lite && slowFrames >= 12) {
        lite = true
        root.dataset.lite = 'true'
      }
      last = now
      elapsed += dt * 1000
      const playback = head.current
      if (playback.swap !== null) {
        playback.fade = Math.max(0, playback.fade - dt / .28)
        if (playback.fade === 0) {
          playback.industry = playback.swap
          playback.swap = null
          playback.t = 0
          playback.mode = playback.manualSwap ? 'play' : 'auto'
          playback.selected = 2
          setIndustry(playback.industry)
        }
      } else {
        playback.fade = Math.min(1, playback.fade + dt / .4)
        if (playback.mode === 'auto') {
          playback.t = Math.min(END, playback.t + dt)
          if (playback.t === END) {
            playback.swap = (playback.industry + 1) % industries.length
            playback.manualSwap = false
            playback.fade = 0
          }
        } else if (playback.mode === 'seek') {
          const seekTo = chapters[playback.selected].start
          const delta = seekTo - playback.t
          playback.t += Math.sign(delta) * Math.min(Math.abs(delta), 4 * dt)
          if (playback.t === seekTo) playback.mode = 'play'
        } else if (playback.mode === 'play') {
          playback.t = Math.min(chapters[playback.selected].end, playback.t + dt)
          if (playback.t >= chapters[playback.selected].end) playback.mode = 'hold'
        } else if (now >= playback.idleAt) playback.mode = 'auto'
      }
      const chapter = playback.t >= 4.41 ? 2 : playback.t >= 2.41 ? 1 : 0
      if (chapter !== activeRef.current) {
        activeRef.current = chapter
        setActive(chapter)
      }
      render(playback.t)
      schedule()
    }

    function schedule() {
      if (visible && !document.hidden && !reduced.current) {
        if (!animation) animation = window.requestAnimationFrame(tick)
      } else {
        window.cancelAnimationFrame(animation)
        animation = 0
        last = null
      }
    }
    function preferences() {
      reduced.current = media.matches
      pointer.current.fine = fine.matches
      lite = lite || device.connection?.saveData === true || (device.deviceMemory ?? 8) <= 4 || !CSS.supports('backdrop-filter', 'blur(1px)') && !CSS.supports('-webkit-backdrop-filter', 'blur(1px)')
      root.dataset.lite = String(lite)
      root.dataset.running = String(!media.matches)
      if (media.matches) {
        for (const node of [...cards, ...details, ...highlights, ...blobElements]) node.removeAttribute('style')
        blobElements.forEach((element, i) => Object.assign(element.style, blobStyle(i)))
        cards.forEach(card => {
          const button = card.querySelector('button')!
          button.style.pointerEvents = ''
          button.tabIndex = 0
        })
        for (const node of [...paths, ...orbs, ...rings]) node.style.opacity = '0'
      } else if (visible && !document.hidden) render(head.current.t)
      schedule()
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule()
    })
    intersection.observe(frame.closest('.vh-hero') ?? frame)
    const resize = new ResizeObserver(() => { width = frame.clientWidth; schedule() })
    resize.observe(frame)
    document.addEventListener('visibilitychange', schedule)
    media.addEventListener('change', preferences)
    fine.addEventListener('change', preferences)
    request.current = schedule
    preferences()
    return () => {
      window.cancelAnimationFrame(animation)
      intersection.disconnect()
      resize.disconnect()
      document.removeEventListener('visibilitychange', schedule)
      media.removeEventListener('change', preferences)
      fine.removeEventListener('change', preferences)
      request.current = null
    }
  }, [])

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const ptr = pointer.current
    if (event.pointerType !== 'mouse' || !ptr.fine || reduced.current) return
    const bounds = event.currentTarget.getBoundingClientRect()
    ptr.targetX = ((event.clientX - bounds.left) / bounds.width - .5) * 2
    ptr.targetY = ((event.clientY - bounds.top) / bounds.height - .5) * 2
  }

  function light(event: PointerEvent<HTMLElement>, index: number) {
    const ptr = pointer.current
    if (event.pointerType !== 'mouse' || !ptr.fine || reduced.current) return
    ptr.hover = index
    const card = event.currentTarget
    const bounds = card.getBoundingClientRect()
    card.style.setProperty('--mx', `${(event.clientX - bounds.left) / bounds.width * card.offsetWidth}px`)
    card.style.setProperty('--my', `${(event.clientY - bounds.top) / bounds.height * card.offsetHeight}px`)
  }

  const content = industries[industry]
  const why = content.why[0].toUpperCase() + content.why.slice(1)
  const story = `Ada asks Ben: ${content.m1} Ben: ${content.m2} ${content.why} Vimbre saves two tasks and the decision with its reason. ${content.cv} It shows what comes first: ${content.wct}`

  const cards = cardContent(content, why)

  return <div className="vgs" data-static-selection={staticSelection}>
    <div className="vgs-tabs" role="tablist" aria-label="Choose your industry" ref={tabsRef}>
      {industries.map(({ n: label }, i) =>
        <button key={label} type="button" className="vgs-tab" id={`${id}-tab-${i}`} role="tab" aria-selected={industry === i}
          aria-controls={`${id}-frame`} tabIndex={industry === i ? 0 : -1} onClick={event => pickIndustry(i, event.timeStamp)}
          onKeyDown={event => {
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? industries.length - 1
              : event.key === 'ArrowLeft' ? (i + industries.length - 1) % industries.length : event.key === 'ArrowRight' ? (i + 1) % industries.length : -1
            if (next < 0) return
            event.preventDefault()
            pickIndustry(next, event.timeStamp)
            tabsRef.current?.querySelectorAll('button')[next]?.focus({ preventScroll: true })
          }}>{label}</button>)}
    </div>
    <div className="vgs-captions" aria-live="polite">
      {chapters.map(({ caption }, i) => <p key={caption} className="vgs-caption" data-current={active === i} aria-hidden={active !== i}>{caption}</p>)}
    </div>
    <div className="vgs-frame" id={`${id}-frame`} ref={frameRef} role="tabpanel" aria-labelledby={`${id}-tab-${industry}`}
      aria-describedby={`${id}-story`} onPointerMove={movePointer} onPointerLeave={() => {
        pointer.current.targetX = 0
        pointer.current.targetY = 0
        pointer.current.hover = -1
      }}>
      <p className="vgs-sr" id={`${id}-story`}>{story}</p>
      <div className="vgs-scene">
        {blobs.map(({ color }, i) => <div key={color} className="vgs-blob" style={blobStyle(i)} aria-hidden="true" />)}
        {dots.map(({ size, color, opacity, blur, z, x, y }) => <div key={x} className="vgs-dot" aria-hidden="true"
          style={{ width: size, height: size, background: color, opacity, filter: `blur(${blur}px)`, zIndex: z, transform: `translate(${x}px,${y}px)` }} />)}
        <div className="vgs-vig" aria-hidden="true" />
        {titles.map((title, i) => <article key={title} className="vgs-card vgs-glass" data-card={i} data-current={active === i} aria-label={title}
          onPointerMove={event => light(event, i)} onPointerLeave={() => { pointer.current.hover = -1 }}>
          <h2 className="vgs-lab"><i aria-hidden="true" />{title}</h2>
          {cards[i]}
          <button type="button" aria-label={chapters[i].label} onClick={event => choose(i, event.timeStamp)} />
        </article>)}
        <svg className="vgs-th" viewBox="0 0 1600 900" aria-hidden="true">
          <defs><linearGradient id={`${id}-thread`} gradientUnits="userSpaceOnUse" x2="1600"><stop stopColor="#2f80ed" /><stop offset="1" stopColor="#4fc3f7" /></linearGradient></defs>
          {[0, 1].map(i => <g key={i}>
            <path className="vgs-line" stroke={`url(#${id}-thread)`} pathLength="1" strokeDasharray="1 2" strokeDashoffset="1" opacity="0" />
            <circle className="vgs-orb" r="9" fill="#fff" stroke="#2f80ed" strokeWidth="3" opacity="0" />
            <circle className="vgs-ring" r="10" fill="none" stroke="#2f80ed" strokeWidth="3" opacity="0" />
          </g>)}
        </svg>
      </div>
    </div>
  </div>
}

function blobStyle(index: number): CSSProperties {
  const { width, height, left, top, color, opacity } = blobs[index]
  return { width, height, left, top, opacity, '--blob-color': color } as CSSProperties
}

function cardContent(content: typeof industries[number], why: string) {
  return [
    <div key="chat">
      <div className="vgs-msg" data-beat><span className="vgs-av vgs-ada" aria-hidden="true">A</span><div className="vgs-bub"><b>Ada</b>{content.m1}</div></div>
      <div className="vgs-msg" data-beat><span className="vgs-av vgs-ben" aria-hidden="true">B</span><div className="vgs-bub"><b>Ben</b>{content.m2}{' '}<span className="vgs-hl">{content.why}</span></div></div>
      <div className="vgs-msg" data-beat><span className="vgs-av vgs-maya" aria-hidden="true">M</span><div className="vgs-bub"><b>Maya</b>{content.m3}</div></div>
    </div>,
    <div key="reasons">
      <div className="vgs-row" data-beat><span className="vgs-tag">Task</span><div><div className="vgs-rt">{content.r1}</div><div className="vgs-rm">Ben · 19 November 2026</div></div></div>
      <div className="vgs-row" data-beat><span className="vgs-tag">Task</span><div><div className="vgs-rt">{content.r2}</div><div className="vgs-rm">Maya · 20 November 2026</div></div></div>
      <div className="vgs-row vgs-dec" data-beat><span className="vgs-tag">Decision</span><div><div className="vgs-rt">{content.dec}</div><div className="vgs-rm"><span className="vgs-hl">{why}</span></div></div></div>
    </div>,
    <div key="handover">
      <div className="vgs-sm" data-beat>Cover person</div>
      <div className="vgs-cov" data-beat><span className="vgs-av vgs-maya" aria-hidden="true">M</span><div><div className="vgs-big">Maya</div><div className="vgs-rm">{content.cv}</div></div></div>
      <div className="vgs-sm" data-beat>What comes first</div>
      <div className="vgs-cov vgs-priority" data-beat><div><div className="vgs-big">{content.wct}</div><div className="vgs-rm">{content.dec}. {why}</div></div></div>
    </div>,
  ]
}
