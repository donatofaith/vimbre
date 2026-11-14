import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'
import { CaptureSourceLogo } from '../capture/CaptureSourceLogo'
import './integration-cluster.css'

const providers = [
  { id: 'teams', name: 'Microsoft Teams', colour: '#6660e8', x: 19, y: 25, depth: 'near' },
  { id: 'trello', name: 'Trello', colour: '#2978ff', x: 49, y: 14, depth: 'far' },
  { id: 'slack', name: 'Slack', colour: '#26b591', x: 81, y: 24, depth: 'mid' },
  { id: 'outlook', name: 'Outlook', colour: '#168bd6', x: 19, y: 73, depth: 'mid' },
  { id: 'github', name: 'GitHub', colour: '#7972ae', x: 48, y: 83, depth: 'far' },
  { id: 'asana', name: 'Asana', colour: '#ef757e', x: 81, y: 72, depth: 'near' },
] as const
type Provider = typeof providers[number]
const depthDistance = { near: 22, mid: 14, far: 8 }
const spring = { stiffness: 390, damping: 31, mass: .7 }

function ProviderTile({ provider, index, to, pointerX, pointerY, active, reveal }: {
  provider: Provider; index: number; to: string; pointerX: MotionValue<number>; pointerY: MotionValue<number>;
  active: boolean; reveal: (id: Provider['id']) => void
}) {
  const { id, name, colour, x, y, depth } = provider
  const distance = depthDistance[depth]
  const shiftX = useTransform(pointerX, value => value * distance)
  const shiftY = useTransform(pointerY, value => value * distance * .75)
  const touch = useRef(false)

  function select(event: MouseEvent<HTMLAnchorElement>) {
    if (!touch.current || active || event.detail === 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    reveal(id)
  }

  return (
    <div className="vh-tool-position" data-depth={depth} data-active={active}
      style={{ '--tile-x': `${x}%`, '--tile-y': `${y}%`, '--tile-colour': colour, '--tile-index': index } as CSSProperties}>
      <motion.div className="vh-tool-parallax" style={{ x: shiftX, y: shiftY }}>
        <div className="vh-tool-float">
          <Link className="vh-tool-glass" to={to} title={name} aria-label={name + ' integration'}
            onPointerDown={event => { touch.current = event.pointerType === 'touch' }} onClick={select}>
            <CaptureSourceLogo provider={id} />
            <span className="vh-tool-name" aria-hidden="true">{name}</span>
          </Link>
        </div>
      </motion.div>
    </div>
  )
}

export function IntegrationCluster({ providerUrl, connectorUrl }: { providerUrl: string; connectorUrl: string }) {
  const cluster = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<Provider['id'] | null>(null)
  const [inView, setInView] = useState(false)
  const [entered, setEntered] = useState(false)
  const reducedMotion = useReducedMotion()
  const pointerX = useSpring(0, spring)
  const pointerY = useSpring(0, spring)

  useEffect(() => {
    const node = cluster.current
    if (!node || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting)
      if (entry.isIntersecting) setEntered(true)
    }, { threshold: .2 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  function parallax(event: PointerEvent<HTMLDivElement>) {
    if (reducedMotion || event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    pointerX.set((event.clientX - box.left) / box.width - .5)
    pointerY.set((event.clientY - box.top) / box.height - .5)
  }

  function reset() {
    pointerX.set(0)
    pointerY.set(0)
  }

  return (
    <section id="integrations" className="vh-tools" aria-label="Works with the tools you already use">
      <div className="vh-wrap vh-tools-wrap">
        <p className="vh-eyebrow">Works with the tools you already use</p>
        <div className="vh-tool-cluster" role="group" aria-label="Available built-in integrations"
          ref={cluster} data-in-view={inView} data-entered={entered} onPointerMove={parallax} onPointerLeave={reset}
          onPointerDown={event => { if (!(event.target as Element).closest('.vh-tool-glass')) setActive(null) }}
          onKeyDown={event => { if (event.key === 'Escape') setActive(null) }}>
          <div className="vh-tool-colours" aria-hidden="true">
            {providers.map(({ id, x, y, colour }, index) => <i key={id}
              style={{ '--tile-x': `${x}%`, '--tile-y': `${y}%`, '--tile-colour': colour, '--tile-index': index } as CSSProperties} />)}
          </div>
          <svg className="vh-tool-connections" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
            {providers.map(({ id, x, y, colour }, index) => {
              const dx = 50 - x
              const dy = 45 - y
              return <g key={id} transform={`translate(${x} ${y}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`}>
                <g className="vh-tool-beam" style={{ transitionDelay: `${index * 48}ms` }}><line x1="0" y1="0" x2={Math.hypot(dx, dy)} y2="0" vectorEffect="non-scaling-stroke"
                  style={{ '--tile-colour': colour } as CSSProperties} /></g>
              </g>
            })}
          </svg>
          <div className="vh-tool-hub" aria-hidden="true" />
          {providers.map((provider, index) => <ProviderTile key={provider.id} provider={provider} index={index} to={providerUrl}
            pointerX={pointerX} pointerY={pointerY} active={active === provider.id} reveal={setActive} />)}
          <Link className="vh-tool-mcp" to={connectorUrl}>MCP connector <span aria-hidden="true">↗︎</span></Link>
        </div>
      </div>
    </section>
  )
}
