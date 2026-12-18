import { useEffect, useRef } from 'react'

/**
 * Background layers, far to near. `speed` is how far each one moves per pixel scrolled; the cards move 1.
 * `tile` is the height in pixels at which its pattern repeats, and must match its size in index.css.
 */
const LAYERS = [
  { className: 'backdrop-glow', speed: 0.17, tile: 1440 },
  { className: 'backdrop-specks-far', speed: 0.35, tile: 500 },
  { className: 'backdrop-specks-near', speed: 0.7, tile: 700 },
]

/** A glow and gold specks behind the page that drift slower than the cards while scrolling. */
export function Backdrop() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      const scrolled = reducedMotion.matches ? 0 : Math.max(0, window.scrollY)
      LAYERS.forEach(({ speed, tile }, i) => {
        const layer = ref.current?.children[i] as HTMLElement | undefined
        // Each layer is one tile taller than the screen, so it can jump back a whole tile without showing.
        if (layer) layer.style.transform = `translate3d(0, ${-((scrolled * speed) % tile)}px, 0)`
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    reducedMotion.addEventListener('change', update)
    return () => {
      window.removeEventListener('scroll', update)
      reducedMotion.removeEventListener('change', update)
    }
  }, [])

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {LAYERS.map(({ className, tile }) => (
        <div key={className} className={`absolute inset-x-0 top-0 ${className}`} style={{ height: `calc(100lvh + ${tile}px)` }} />
      ))}
    </div>
  )
}
