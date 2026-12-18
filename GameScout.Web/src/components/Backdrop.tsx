import { useEffect, useRef } from 'react'

/**
 * Star layers, far to near. `speed` is how far each one moves per pixel scrolled; the cards move 1. `tile` is the
 * height of its image in pixels, which repeats.
 */
const LAYERS = [
  { image: '/stars-far.svg', speed: 0.06, tile: 900 },
  { image: '/stars-mid.svg', speed: 0.125, tile: 1100 },
  { image: '/stars-near.svg', speed: 0.25, tile: 1300 },
]

/** A star field behind the page that drifts slower than the cards while scrolling. */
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
      {LAYERS.map(({ image, tile }) => (
        <div
          key={image}
          className="absolute inset-x-0 top-0"
          style={{ height: `calc(100lvh + ${tile}px)`, backgroundImage: `url(${image})` }}
        />
      ))}
    </div>
  )
}
