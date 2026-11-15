import { useEffect, useRef, useState } from 'react'

export function useDemoPlayback(threshold: number, desktopOnly = false) {
  const ref = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const motion = window.matchMedia(desktopOnly
      ? '(min-width: 900px) and (prefers-reduced-motion: no-preference)'
      : '(prefers-reduced-motion: no-preference)')
    let visible = false
    const update = () => setPlaying(visible && !document.hidden && motion.matches)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= threshold
      update()
    }, { threshold })
    observer.observe(element)
    document.addEventListener('visibilitychange', update)
    motion.addEventListener('change', update)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
      motion.removeEventListener('change', update)
    }
  }, [threshold, desktopOnly])

  return { ref, playing }
}
