import {headline} from './public-content'

const rotatingPhrases = ['continue', 'pick up', 'hand over'] as const

export function HeroHeadline({index=0}:{index?:number}) {
  return <h1 id="hero-title" tabIndex={-1}>
    <span className="sr-only">{headline}</span>
    <span aria-hidden="true" className="vimbre-hero-fixed">Make work easier to</span>{' '}
    <span aria-hidden="true" className="vimbre-hero-highlight">
      <span className="vimbre-hero-dot"/>
      <span className="vimbre-hero-rotating">
        {rotatingPhrases.map((phrase, position) => (
          <span key={phrase} className={position === index % rotatingPhrases.length ? 'vimbre-hero-current' : undefined}>
            {phrase}
          </span>
        ))}
      </span>
    </span>
    <span aria-hidden="true">.</span>
  </h1>
}
