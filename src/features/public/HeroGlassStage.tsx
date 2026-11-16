import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, FocusEvent, PointerEvent, ReactNode } from 'react'
import { industries } from './industry-examples'
import type { IndustryPack } from './industry-examples'
import './hero-glass-stage.css'

const assetSizes = '(min-width: 1024px) min(660px, 53vw), (min-width: 768px) 620px, 90vw'
const phoneQuery = '(max-width: 767px)'
const advanceAfter = 8000
const swapDelay = 180

function sources(path: string, responsive?: boolean) {
  if (!responsive) return undefined
  const variant = (width: number) => path.replace(/\.webp$/, `-${width}.webp`)
  return `${variant(600)} 600w, ${path} 900w, ${variant(1200)} 1200w`
}

function layerSources(pack: IndustryPack) {
  const assets = pack.assets
  if (!assets) return []
  return [assets.body, assets.extras, assets.shadow].filter((path): path is string => Boolean(path))
}

function finishSentence(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function centerIndustryTab(row: HTMLDivElement, behavior: ScrollBehavior) {
  const selected = row.querySelector<HTMLElement>('[aria-selected="true"]')
  if (!selected) return
  const offset = selected.getBoundingClientRect().left - row.getBoundingClientRect().left
  row.scrollTo({ left: row.scrollLeft + offset - (row.clientWidth - selected.offsetWidth) / 2, behavior })
}

export function HeroGlassLayout({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  const id = useId()
  const [selection, setSelection] = useState({ index: 0, previous: 0, revision: 0 })
  const [motion, setMotion] = useState(false)
  const [{ inView, hasEntered }, setStageVisibility] = useState({ inView: false, hasEntered: false })
  const [tabsInView, setTabsInView] = useState(false)
  const [tabVisible, setTabVisible] = useState(true)
  const [focused, setFocused] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const tabList = useRef<HTMLDivElement>(null)
  const swap = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const touchStart = useRef<{ id: number; x: number; y: number } | null>(null)
  const pack = industries[selection.index]

  useEffect(() => {
    const preferences = window.matchMedia('(prefers-reduced-motion: no-preference)')
    const updateMotion = () => setMotion(preferences.matches)
    const updateVisibility = () => setTabVisible(document.visibilityState === 'visible')
    const frame = requestAnimationFrame(() => { updateMotion(); updateVisibility() })
    const stageNode = stage.current
    const tabsNode = tabList.current
    const phone = window.matchMedia(phoneQuery)
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const visible = entry.intersectionRatio >= .15
        if (entry.target === stageNode) {
          setStageVisibility(previous => ({ inView: visible, hasEntered: visible || previous.hasEntered }))
        } else {
          setTabsInView(phone.matches && visible)
        }
      }
    }, { threshold: .15 })
    if (stageNode) observer.observe(stageNode)
    function observePhoneTabs() {
      if (!tabsNode) return
      if (phone.matches) observer.observe(tabsNode)
      else {
        observer.unobserve(tabsNode)
        setTabsInView(false)
      }
    }
    observePhoneTabs()
    phone.addEventListener('change', observePhoneTabs)
    preferences.addEventListener('change', updateMotion)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(swap.current)
      observer.disconnect()
      phone.removeEventListener('change', observePhoneTabs)
      preferences.removeEventListener('change', updateMotion)
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [])

  useEffect(() => {
    function warmImages() {
      for (const pack of industries.slice(1)) {
        for (const path of layerSources(pack)) {
          const image = new Image()
          image.fetchPriority = 'low'
          image.sizes = assetSizes
          image.srcset = sources(path, pack.assets?.responsive) ?? ''
          image.src = path
        }
      }
    }
    if ('requestIdleCallback' in window) {
      const task = window.requestIdleCallback(warmImages)
      return () => window.cancelIdleCallback(task)
    }
    const task = setTimeout(warmImages, 1500)
    return () => clearTimeout(task)
  }, [])

  useEffect(() => {
    const row = tabList.current
    if (!row) return
    function alignEdges() {
      if (!row || !window.matchMedia(phoneQuery).matches) return
      const tabs = row.querySelectorAll('button')
      row.style.setProperty('--tabs-start', `${Math.max(0, (row.clientWidth - tabs[0].offsetWidth) / 2 - 8)}px`)
      row.style.setProperty('--tabs-end', `${Math.max(0, (row.clientWidth - tabs[tabs.length - 1].offsetWidth) / 2 - 8)}px`)
      centerIndustryTab(row, 'instant')
    }
    alignEdges()
    const resize = new ResizeObserver(alignEdges)
    resize.observe(row)
    return () => resize.disconnect()
  }, [])

  useEffect(() => {
    const row = tabList.current
    if (row && window.matchMedia(phoneQuery).matches) {
      centerIndustryTab(row, motion && selection.revision > 0 ? 'smooth' : 'instant')
    }
  }, [selection.revision, motion])

  const storyInView = inView || tabsInView
  useEffect(() => {
    if (!motion || !storyInView || !tabVisible || focused || leaving) return
    const auto = setTimeout(() => {
      setLeaving(true)
      swap.current = setTimeout(() => {
        setSelection({ index: (selection.index + 1) % industries.length, previous: selection.index, revision: selection.revision + 1 })
        setLeaving(false)
      }, swapDelay)
    }, advanceAfter)
    return () => clearTimeout(auto)
  }, [motion, storyInView, tabVisible, focused, leaving, selection])

  function select(index: number) {
    clearTimeout(swap.current)
    if (index === selection.index) {
      setLeaving(false)
      return
    }
    const show = () => {
      setSelection({ index, previous: selection.index, revision: selection.revision + 1 })
      setLeaving(false)
    }
    if (!motion) {
      show()
      return
    }
    setLeaving(true)
    swap.current = setTimeout(show, swapDelay)
  }

  function setParallax(event: PointerEvent<HTMLDivElement>) {
    if (!motion || event.pointerType !== 'mouse') return
    const bounds = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--pointer-x', String(2 * (event.clientX - bounds.left) / bounds.width - 1))
    event.currentTarget.style.setProperty('--pointer-y', String(2 * (event.clientY - bounds.top) / bounds.height - 1))
  }

  function swipeStart(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch' || !event.isPrimary) return
    touchStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function swipeEnd(event: PointerEvent<HTMLDivElement>) {
    const start = touchStart.current
    if (start?.id !== event.pointerId) return
    touchStart.current = null
    const x = event.clientX - start.x
    const y = event.clientY - start.y
    if (Math.abs(x) < 40 || Math.abs(x) <= Math.abs(y)) return
    select((selection.index + (x < 0 ? 1 : -1) + industries.length) % industries.length)
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
  }

  const style = {
    '--scene-accent': pack.accent,
    '--previous-accent': industries[selection.previous].accent,
    '--body-scale': pack.assets?.scale ?? 1,
  } as CSSProperties

  return <div className="vh-wrap vh-hero-grid vgs" onFocus={event => setFocused(!window.matchMedia(phoneQuery).matches || event.target.matches(':focus-visible'))} onBlur={handleBlur} style={style}>
    <div className="vh-hero-copy-block">{children}</div>
    <div className="vgs-tabs" role="tablist" aria-label="Choose your industry" ref={tabList}>
      {industries.map(({ id: key, n }, index) => (
        <button key={key} type="button" className="vgs-tab" id={`${id}-tab-${index}`} role="tab" aria-selected={selection.index === index}
          aria-controls={`${id}-stage`} tabIndex={selection.index === index ? 0 : -1} onClick={() => select(index)}
          onKeyDown={event => {
            const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
            const next = direction ? (index + direction + industries.length) % industries.length
              : event.key === 'Home' ? 0 : event.key === 'End' ? industries.length - 1 : null
            if (next === null) return
            event.preventDefault()
            select(next)
            tabList.current?.querySelectorAll('button')[next]?.focus({ preventScroll: true })
          }}>{n}</button>
      ))}
    </div>
    <div className="vh-hero-actions-block">{actions}</div>
    <div className="vgs-object-stage" ref={stage} id={`${id}-stage`} role="tabpanel" aria-live="polite" aria-atomic="true" aria-labelledby={`${id}-tab-${selection.index}`} aria-describedby={`${id}-description`}
      data-motion={motion && hasEntered} data-first={selection.revision === 0} data-leaving={leaving} data-paused={!inView || !tabVisible}
      onPointerDown={swipeStart} onPointerUp={swipeEnd} onPointerCancel={() => { touchStart.current = null }}
      onPointerMove={setParallax} onPointerLeave={event => {
        event.currentTarget.style.removeProperty('--pointer-x')
        event.currentTarget.style.removeProperty('--pointer-y')
      }}>
      <p className="vgs-sr" id={`${id}-description`}>An example of a conversation becoming a task, a decision with its reason, and a handover. {pack.cv}</p>
      <div className="vgs-scene-circle" aria-hidden="true"><span key={selection.revision} /></div>
      <div className="vgs-object-scene" key={selection.revision} data-assets={Boolean(pack.assets)}>
        {pack.assets && <SceneObject pack={pack} priority={selection.revision === 0} />}
        <article className="vgs-object-card">
          <p className="vgs-thread-label">{pack.n} thread</p>
          <div className="vgs-card-results">
            <h2>{pack.dec}</h2>
            <div className="vgs-why-block">
              <span className="vgs-why-pill">Why</span>
              <p className="vgs-why-text">{finishSentence(pack.why)}</p>
            </div>
            <p className="vgs-scene-task"><span>Task</span>{pack.r1}</p>
            <p className="vgs-scene-handover"><span aria-hidden="true">↗</span>{pack.wct}</p>
          </div>
          {motion && <>
            <div className="vgs-scene-chat" aria-hidden="true">
              <h3 className="vgs-scene-phase">Conversation</h3>
              <div className="vgs-scene-message">
                <span className="vgs-av vgs-ada">A</span><p><b>Ada</b><span>{pack.m1}</span></p>
              </div>
              <div className="vgs-scene-message">
                <span className="vgs-av vgs-ben">B</span><p><b>Ben</b><span>{pack.m2} {pack.why}</span></p>
              </div>
            </div>
            <div className="vgs-handover-preview" aria-hidden="true">
              <h3 className="vgs-scene-phase">Handover</h3>
              <div className="vgs-handover-owner">
                <span className="vgs-av vgs-maya">M</span>
                <div><strong>Maya</strong><p>{pack.cv}</p></div>
              </div>
              <div className="vgs-handover-priority"><strong>What comes first</strong><p>{pack.wct}</p></div>
            </div>
          </>}
        </article>
      </div>
    </div>
  </div>
}

function SceneObject({ pack, priority }: { pack: IndustryPack; priority: boolean }) {
  const assets = pack.assets!
  return <div className="vgs-object-arrival">
    <div className="vgs-object-shadow">
      {assets.shadow && <img src={assets.shadow} srcSet={sources(assets.shadow, assets.responsive)} sizes={assetSizes} alt="" />}
    </div>
    <div className="vgs-object-shift">
      <div className="vgs-object-float">
        <img className="vgs-object-body" src={assets.body} srcSet={sources(assets.body, assets.responsive)} sizes={assetSizes}
          fetchPriority={priority ? 'high' : 'auto'} decoding="async" alt={assets.alt} />
        {assets.extras && <img className="vgs-object-extras" src={assets.extras} srcSet={sources(assets.extras, assets.responsive)} sizes={assetSizes} alt="" />}
        <span className="vgs-object-tag" aria-hidden="true">{pack.tag}</span>
      </div>
    </div>
  </div>
}
