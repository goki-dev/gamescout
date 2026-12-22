import { useEffect, useRef } from 'react'

/**
 * Soft patches of lighter blue and near-black, far to near. Sizes and positions are shares of the screen; `speed` is
 * pixels moved per pixel scrolled.
 */
const GLOWS = [
  { color: 'rgb(22 56 150 / 0.2)', size: 1.1, left: -0.35, top: -0.3, speed: 0.06, drift: '46s' },
  { color: 'rgb(0 0 0 / 0.95)', size: 1.15, left: 0.4, top: 0.05, speed: 0.12, drift: '58s' },
  { color: 'rgb(14 60 135 / 0.12)', size: 0.8, left: 0.1, top: 0.9, speed: 0.2, drift: '39s' },
]

/** Floating dots, far to near. `tile` is the height of the image in pixels, which repeats. */
const PARTICLES = [
  { image: '/particles-small.svg', tile: 700, speed: 0.08, rise: '110s' },
  { image: '/particles-medium.svg', tile: 800, speed: 0.18, rise: '85s' },
  { image: '/particles-large.svg', tile: 900, speed: 0.32, rise: '65s' },
]

/**
 * The page background: patches of light and shadow that drift slowly over blue-black, and dots that float upward. Every layer
 * also moves at its own speed while scrolling. It all stays still when the device is set to reduce motion.
 */
export function Backdrop() {
  const glowsRef = useRef<HTMLDivElement>(null)
  const particlesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      const scrolled = reducedMotion.matches ? 0 : Math.max(0, window.scrollY)
      const { innerWidth, innerHeight } = window

      GLOWS.forEach(({ size, left, top, speed }, i) => {
        const glow = glowsRef.current?.children[i] as HTMLElement | undefined
        if (!glow) return
        const px = size * Math.max(innerWidth, innerHeight)
        // A glow that leaves at the top comes back from below the screen, where the jump can't be seen.
        const loop = innerHeight + px * 1.4
        const y = top * innerHeight + px * 1.2 - scrolled * speed
        glow.style.width = glow.style.height = `${px}px`
        glow.style.transform = `translate3d(${left * innerWidth}px, ${(((y % loop) + loop) % loop) - px * 1.2}px, 0)`
      })
      PARTICLES.forEach(({ tile, speed }, i) => {
        const layer = particlesRef.current?.children[i] as HTMLElement | undefined
        if (layer) layer.style.transform = `translate3d(0, ${-((scrolled * speed) % tile)}px, 0)`
      })
      // No dots over the header art: they start where it ends on the page, and fill the screen once it's scrolled past.
      const particles = particlesRef.current
      if (particles) {
        const hero = document.querySelector<HTMLElement>('.hero')
        const end = hero ? hero.offsetHeight - Math.max(0, window.scrollY) : 0
        const mask = end > 0 ? `linear-gradient(to bottom, transparent ${end * 0.75}px, #000 ${end}px)` : 'none'
        particles.style.maskImage = mask
        particles.style.webkitMaskImage = mask
      }
    }
    update()
    // The art arrives after the page loads, so look for it again for a little while.
    const retries = [500, 1500, 3000, 6000].map((delay) => setTimeout(update, delay))
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    reducedMotion.addEventListener('change', update)
    return () => {
      retries.forEach(clearTimeout)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      reducedMotion.removeEventListener('change', update)
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div ref={glowsRef}>
        {GLOWS.map(({ color, drift }) => (
          <div key={color} className="absolute left-0 top-0">
            <div
              className="backdrop-drift size-full"
              style={{ backgroundImage: `radial-gradient(closest-side, ${color}, transparent)`, animationDuration: drift }}
            />
          </div>
        ))}
      </div>
      <div ref={particlesRef}>
        {PARTICLES.map(({ image, tile, rise }) => (
          <div key={image} className="absolute inset-x-0 top-0">
            {/* Two tiles taller than the screen: one for scrolling and one for rising. */}
            <div
              className="backdrop-rise"
              style={{
                height: `calc(100lvh + ${2 * tile}px)`,
                backgroundImage: `url(${image})`,
                animationDuration: rise,
                ['--tile' as string]: `${tile}px`,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
