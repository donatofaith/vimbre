import { useEffect, useRef } from 'react'
import type { CSSProperties, ReactNode, RefObject } from 'react'
import { WorkspaceIcon } from '../../components/ui/WorkspaceIcon'
import { continuityDefinition } from './homepage-content'
import './loop-story.css'

type Mood = 'worried' | 'relieved' | 'curious' | 'surprised' | 'happy'
export function LoopAvatar({ mood, className = '' }: { mood: Mood; className?: string }) {
  return <img className={`ls-avatar ${className}`} data-mood={mood} src={`/avatars/${mood}.webp`} alt="" width={420} height={554} loading="lazy" decoding="async" draggable={false} />
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const ease = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t) }

/** Follows the scroll with a short glide. `target` returns 0 to 1, `paint` draws that moment. */
function followScroll(element: HTMLElement, target: () => number, paint: (progress: number) => void) {
  let current = target(), frame = 0, near = true
  const step = () => {
    const goal = target()
    current += (goal - current) * .26
    if (Math.abs(goal - current) < .0008) current = goal
    paint(current)
    frame = current === goal ? 0 : requestAnimationFrame(step)
  }
  const wake = () => { if (near && !frame) frame = requestAnimationFrame(step) }
  const watch = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; wake() }, { rootMargin: '30% 0px' })
  watch.observe(element)
  window.addEventListener('scroll', wake, { passive: true })
  paint(current)
  return { redraw: () => { current = target(); paint(current) }, stop: () => { cancelAnimationFrame(frame); watch.disconnect(); window.removeEventListener('scroll', wake) } }
}
/** Marks a scene while it fills the middle of the screen, so floating buttons can step aside. */
function useClearScene(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const section = root.current
    if (!section) return
    const watch = new IntersectionObserver(([entry]) => { section.toggleAttribute('data-clear', entry.isIntersecting) }, { rootMargin: '-45% 0px' })
    watch.observe(section)
    return () => watch.disconnect()
  }, [root])
}
/** Runs `start` only while the visitor allows motion, and undoes it if that changes. */
function whileMotionAllowed(start: () => () => void) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let stop = reduced.matches ? undefined : start()
  const change = () => { stop?.(); stop = reduced.matches ? undefined : start() }
  reduced.addEventListener('change', change)
  return () => { reduced.removeEventListener('change', change); stop?.() }
}

type Card = { source: string; icon: string; note: string; away?: boolean; title: string; detail: string }
const columns: { title: string; cards: Card[] }[] = [
  { title: 'Tasks', cards: [
    { source: 'Chat · Maya', icon: 'chat', note: 'Can someone send the quote by Friday?', title: 'Send the quote', detail: 'Tom · Due Friday' },
    { source: 'Meeting · Monday', icon: 'people', note: 'We need to book the client review…', title: 'Book the review', detail: 'Maya · Due Tuesday' },
  ] },
  { title: 'Decisions', cards: [
    { source: 'Email · Re: Re: Price', icon: 'record', note: 'So did we agree the new price or not?', title: 'Keep the price', detail: 'Why: signed for a year' },
    { source: 'Meeting · Page 4', icon: 'people', note: 'Second supplier, I think?', title: 'Second supplier', detail: 'Why: faster delivery' },
  ] },
  { title: 'Handovers', cards: [
    { source: 'Chat · Priya', icon: 'chat', note: 'I’ll chase the invoice when I’m back', away: true, title: 'Priya’s invoice', detail: 'Cover: Tom' },
    { source: 'Email · Dan', icon: 'record', note: 'Auto reply: Friday was my last day', away: true, title: 'Dan’s clients', detail: 'Cover: Maya' },
  ] },
]
// Where each loose card floats before it is sorted: across, down, tilt. Order follows the columns above.
const looseWide = [[.47, .135, -5], [.72, .2, 6], [.92, .32, -6], [.76, .6, 5], [.93, .78, -5], [.13, .8, 6]]
const looseNarrow = [[.25, .37, -5], [.75, .39, 4], [.22, .535, 4], [.78, .555, -5], [.23, .92, -4], [.77, .9, 5]]
const POINTS = 300

/** Scenes one and two: loose messages are sorted into tasks, decisions and handovers. */
export function LoopTurn() {
  const root = useRef<HTMLElement>(null)
  useClearScene(root)
  useEffect(() => {
    const section = root.current
    const stage = section?.querySelector<HTMLElement>('.ls-stage')
    const board = section?.querySelector<HTMLElement>('.ls-board')
    const person = section?.querySelector<HTMLElement>('.ls-person')
    const copy = section?.querySelector<HTMLElement>('.ls-copy')
    if (!section || !stage || !board || !person || !copy) return
    const cards = Array.from(section.querySelectorAll<HTMLElement>('.ls-card'))
    const header = document.querySelector('.rs-header')
    const lines = section.querySelectorAll<SVGPathElement>('.ls-line path')
    return whileMotionAllowed(() => {
      section.dataset.live = ''
      let shift: number[][] = [], personShift = [0, 0, 1], top = 0, settled = 1, tangle: number[][] = [], loop: number[][] = []
      const measure = () => {
        // The pinned scene needs room. Very short screens get the plain layout.
        top = Math.round(Math.max(0, header?.getBoundingClientRect().bottom ?? 0))
        section.style.setProperty('--ls-top', `${top}px`)
        if (window.innerHeight - top < (window.innerWidth < 900 ? 505 : 440)) { delete section.dataset.live; return }
        section.dataset.live = ''
        const w = stage.clientWidth, h = stage.clientHeight, narrow = w < 900
        const inner = Math.min(w, 1240), left = (w - inner) / 2
        shift = cards.map((card, i) => {
          const [x, y, tilt] = (narrow ? looseNarrow : looseWide)[i]
          return [left + x * inner - card.offsetLeft - card.offsetWidth / 2, y * h - card.offsetTop - card.offsetHeight / 2, tilt]
        })
        personShift = narrow
          ? [w / 2 - person.offsetLeft - person.offsetWidth / 2, h - person.offsetTop - person.offsetHeight + 4, h * .42 / person.offsetHeight]
          : [w / 2 - person.offsetLeft - person.offsetWidth / 2, 0, 1.08]
        // On short screens the sorted scene keeps the avatar clear of the text above it.
        settled = narrow ? 1 : Math.min(1, (h - copy.offsetTop - copy.offsetHeight - 14) / person.offsetHeight)
        const pad = narrow ? 7 : 24, bx = board.offsetLeft - pad, by = board.offsetTop - pad, bw = board.offsetWidth + pad * 2, bh = board.offsetHeight + pad * 2
        tangle = []; loop = []
        for (let i = 0; i <= POINTS; i++) {
          const t = i / POINTS * Math.PI * 2
          tangle.push([w / 2 + inner * (.36 * Math.sin(3 * t + .5) + .12 * Math.sin(7 * t)), h * (narrow ? .68 + .2 * Math.sin(4 * t + 1) + .07 * Math.cos(9 * t) : .56 + .26 * Math.sin(4 * t + 1) + .1 * Math.cos(9 * t))])
          const c = Math.cos(t - Math.PI * .75), s = Math.sin(t - Math.PI * .75), power = narrow ? .14 : .2
          loop.push([bx + bw / 2 + Math.sign(c) * Math.abs(c) ** power * bw / 2, by + bh / 2 + Math.sign(s) * Math.abs(s) ** power * bh / 2])
        }
      }
      const paint = (p: number) => {
        if (!('live' in section.dataset)) { cards.forEach(card => card.removeAttribute('style')); person.removeAttribute('style'); return }
        if (Math.abs((header?.getBoundingClientRect().bottom ?? 0) - top) > 1) measure()
        const turn = ease((p - .12) / .5)
        section.style.setProperty('--turn', turn.toFixed(3))
        cards.forEach((card, i) => {
          const loose = 1 - ease((p - .08 - i * .035) / .36)
          const [x, y, tilt] = shift[i]
          card.style.transform = `translate(${(x * loose).toFixed(1)}px,${(y * loose).toFixed(1)}px) rotate(${(tilt * loose).toFixed(2)}deg)`
          card.style.setProperty('--loose', loose.toFixed(3))
        })
        const [px, py, scale] = personShift
        person.style.transform = `translate(${(px * (1 - turn)).toFixed(1)}px,${(py * (1 - turn)).toFixed(1)}px) scale(${(settled + (scale - settled) * (1 - turn)).toFixed(3)})`
        const d = tangle.map(([x, y], i) => `${i ? 'L' : 'M'}${(x + (loop[i][0] - x) * turn).toFixed(1)} ${(y + (loop[i][1] - y) * turn).toFixed(1)}`).join('') + 'Z'
        lines.forEach(line => line.setAttribute('d', d))
      }
      const travelled = () => {
        const range = section.offsetHeight - stage.offsetHeight
        return range > 0 ? clamp((stage.getBoundingClientRect().top - section.getBoundingClientRect().top) / range) : 1
      }
      measure()
      const scroll = followScroll(section, travelled, paint)
      const resize = new ResizeObserver(() => { measure(); scroll.redraw() })
      resize.observe(stage); resize.observe(board)
      return () => {
        scroll.stop(); resize.disconnect(); delete section.dataset.live
        section.style.removeProperty('--turn'); section.style.removeProperty('--ls-top'); cards.forEach(card => card.removeAttribute('style')); person.removeAttribute('style')
      }
    })
  }, [])

  return <section id="product" ref={root} className="ls ls-turn" aria-labelledby="problem-title"><div className="ls-stage">
    <svg className="ls-line" aria-hidden="true"><path className="ls-line-tangled" /><path className="ls-line-loop" /></svg>
    <div className="ls-inner">
      <div className="ls-copy">
        <div className="ls-before"><p className="ls-label">Without Vimbre</p><h2 id="problem-title">Every tool you use stores the task. None of them stores the reason.</h2></div>
        <div className="ls-after"><p className="ls-label">With Vimbre</p><h2>Work continues from a trusted record.</h2><p>{continuityDefinition}</p></div>
      </div>
      <div className="ls-person"><div className="ls-person-figure"><LoopAvatar mood="worried" /><LoopAvatar mood="relieved" /></div></div>
      <p className="ls-bubble">Who agreed this?</p>
      <div className="ls-board">{columns.map(column => <div className="ls-column" key={column.title}><h3>{column.title}</h3><ul>{column.cards.map((card, i) =>
        <li className="ls-card" key={card.title} data-kind={column.title}><div className="ls-drift" style={{ '--drift': `${-i * 2.3 - column.title.length * .7}s` } as CSSProperties}>
          <div className="ls-loose" aria-hidden="true"><small><WorkspaceIcon name={card.icon} />{card.source}{card.away && <b>Away</b>}</small><span>{card.note}</span></div>
          <div className="ls-sorted"><strong>{card.title}</strong><span>{card.detail}</span></div>
        </div></li>)}</ul></div>)}</div>
    </div>
  </div></section>
}

const features = [
  ['My day', 'sun'], ['Records', 'projects'], ['Decision log', 'check'], ['My role', 'user-round'], ['Cover duties', 'clipboard-check'],
  ['Weekly summary', 'chart'], ['Ask Vimbre AI', 'sparkles'], ['Listen (with consent)', 'mic'], ['Team chat', 'chat'], ['Integrations', 'plug'],
] as const

// Where each chip lands on a wide screen: across from the middle, then down the fan.
const fanSpots = [[-1, 78], [-.8, 57], [-.94, 36], [-.6, 19], [-.22, 3], [.22, 3], [.6, 19], [.94, 36], [.8, 57], [1, 78]]

/** Scene four: everything else in the workspace fans out around the avatar. */
export function LoopFeatures() {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const section = root.current
    const fan = section?.querySelector<HTMLElement>('.ls-fan')
    const figure = section?.querySelector<HTMLElement>('.ls-fan-person')
    if (!section || !fan || !figure) return
    const chips = Array.from(section.querySelectorAll<HTMLElement>('.ls-chip'))
    return whileMotionAllowed(() => {
      let from: number[][] = []
      const measure = () => {
        const x = figure.offsetLeft + figure.offsetWidth / 2, y = figure.offsetTop + figure.offsetHeight * .5
        from = chips.map(chip => [x - chip.offsetLeft - chip.offsetWidth / 2, y - chip.offsetTop - chip.offsetHeight / 2])
      }
      const paint = (p: number) => {
        section.style.setProperty('--open', p.toFixed(3))
        chips.forEach((chip, i) => {
          // The middle chips leave first, then the fan opens outwards.
          const order = Math.abs(i - (chips.length - 1) / 2) / chips.length
          const t = clamp((p - order * .7) / .55), out = 1 - (1 - t) ** 3
          chip.style.transform = `translate(${(from[i][0] * (1 - out)).toFixed(1)}px,${(from[i][1] * (1 - out)).toFixed(1)}px) scale(${(.4 + .6 * out).toFixed(3)})`
          chip.style.opacity = clamp(t * 3).toFixed(2)
        })
      }
      measure()
      const scroll = followScroll(section, () => { const box = fan.getBoundingClientRect(), view = window.innerHeight; return clamp((view * .82 - box.top) / Math.min(box.height * .85, view * .6)) }, paint)
      const resize = new ResizeObserver(() => { measure(); scroll.redraw() })
      resize.observe(fan)
      return () => { scroll.stop(); resize.disconnect(); section.style.removeProperty('--open'); chips.forEach(chip => { chip.style.removeProperty('transform'); chip.style.removeProperty('opacity') }) }
    })
  }, [])
  return <section id="features" ref={root} className="ls ls-features" aria-labelledby="features-title">
    <h2 id="features-title">More than decisions or handovers.</h2>
    <div className="ls-fan">
      <svg className="ls-fan-line" viewBox="0 0 1120 560" preserveAspectRatio="none" aria-hidden="true"><path d="M40 540C60 180 300 40 560 40s500 140 520 500" pathLength={1} /></svg>
      <ul>{features.map(([name, icon], i) => {
        const [x, y] = fanSpots[i]
        return <li className="ls-chip" key={name} style={{ '--x': x, '--y': `${y}%` } as CSSProperties}>
          {icon === 'mic' ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3" /></svg> : <WorkspaceIcon name={icon} />}{name}</li>
      })}</ul>
      <div className="ls-fan-person"><LoopAvatar mood="surprised" /></div>
    </div>
  </section>
}

/** Scene five: the loop closes around the team and the page ends on one action. */
export function LoopClose({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null)
  useClearScene(root)
  useEffect(() => {
    const section = root.current
    const team = section?.querySelector<HTMLElement>('.ls-team')
    if (!section || !team) return
    return whileMotionAllowed(() => {
      const scroll = followScroll(section, () => { const box = team.getBoundingClientRect(), view = window.innerHeight; return clamp((view * .86 - box.top) / (view * .55)) }, p => section.style.setProperty('--draw', p.toFixed(3)))
      return () => { scroll.stop(); section.style.removeProperty('--draw') }
    })
  }, [])
  return <section ref={root} className="ls ls-close" aria-labelledby="closing-title">
    <p className="ls-label">Work continuity software for teams.</p>
    <h2 id="closing-title">Keep work in Loop.</h2>
    <div className="ls-team">
      <svg viewBox="0 0 1500 610" aria-hidden="true"><path className="ls-loop-back" d="M34 452C60 210 1440 150 1466 392" pathLength={1} /></svg>
      <img src="/avatars/team.webp" alt="Five teammates standing together" width={1500} height={610} loading="lazy" decoding="async" />
      <svg viewBox="0 0 1500 610" aria-hidden="true"><path className="ls-loop-front" d="M1466 392C1490 610 60 650 34 452" pathLength={1} /></svg>
    </div>
    <div className="ls-end"><div className="ls-end-copy">{children}</div><LoopAvatar mood="happy" /></div>
  </section>
}
