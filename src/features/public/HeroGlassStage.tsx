import type { ReactNode } from 'react'
import './hero-glass-stage.css'

/** The homepage hero now presents the product demo directly below its centred copy. */
export function HeroGlassLayout({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return <div className="vh-wrap vh-hero-grid vgs vh-hero-centred">
    <div className="vh-hero-copy-block">{children}</div>
    <div className="vh-hero-actions-block">{actions}</div>
  </div>
}
