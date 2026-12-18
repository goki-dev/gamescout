import { useEffect, useRef } from 'react'
import { useHeroImage } from '../hooks/useHero'

/**
 * Artwork of the top Legendary drop on Steam, behind the header and the top of the page. It scrolls much slower
 * than the page and fades out on the way, and shifts a little with the mouse. Also adds the space that shows it.
 */
export function Hero() {
  const { data: imageUrl, isPending } = useHeroImage()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const hero = ref.current
    if (!hero || !imageUrl) return

    const onScroll = () => {
      const progress = Math.min(1, Math.max(0, window.scrollY) / hero.offsetHeight)
      hero.style.setProperty('--progress', progress.toFixed(4))
    }
    const onPointerMove = ({ pointerType, clientX, clientY }: PointerEvent) => {
      if (pointerType !== 'mouse') return
      hero.style.setProperty('--px', ((clientX / window.innerWidth) * 2 - 1).toFixed(3))
      hero.style.setProperty('--py', ((clientY / window.innerHeight) * 2 - 1).toFixed(3))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [imageUrl])

  // The page works without the artwork, so leave it out if there's no Legendary drop or Steam doesn't answer.
  if (!isPending && !imageUrl) return null
  return (
    <>
      {imageUrl && (
        <div ref={ref} aria-hidden="true" className="hero">
          <img src={imageUrl} alt="" className="hero-art" />
        </div>
      )}
      {/* Reserved while loading too, so the page doesn't jump when the artwork arrives. */}
      <div className="h-32 sm:h-56" />
    </>
  )
}
