import { useEffect, useRef, useState } from 'react'
import { useHeroGames } from '../hooks/useHero'

const SLIDE_MS = 7000

/**
 * Artwork of top games on sale, behind the header and the top of the page, fading from one to the next. It scrolls
 * much slower than the page and fades out on the way, and shifts a little with the mouse. Also adds the space that
 * shows it, with the game's title.
 */
export function Hero() {
  const { data: games = [], isPending } = useHeroGames()
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [loaded, setLoaded] = useState<number[]>([])
  const [failed, setFailed] = useState<number[]>([])
  const [isPaused, setIsPaused] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const spaceRef = useRef<HTMLDivElement>(null)

  const slides = games.filter((game) => !failed.includes(game.appId))
  const current = slides.find((game) => game.appId === currentId) ?? slides[0]
  const next = slides[(slides.indexOf(current) + 1) % slides.length]
  const hasArt = slides.length > 0
  const isNextReady = next !== current && loaded.includes(next.appId)

  useEffect(() => {
    if (!isNextReady || isPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => setCurrentId(next.appId), SLIDE_MS)
    return () => clearTimeout(timer)
  }, [isNextReady, isPaused, next?.appId])

  useEffect(() => {
    const hero = ref.current
    const space = spaceRef.current
    if (!hero || !space || !hasArt) return

    const onScroll = () => {
      const progress = Math.min(1, Math.max(0, window.scrollY) / hero.offsetHeight)
      hero.style.setProperty('--progress', progress.toFixed(4))
      // The artwork ends behind the search box, so it's never behind the list, wherever the page is scrolled.
      hero.style.setProperty('--end', `${Math.round(space.getBoundingClientRect().bottom)}px`)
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
  }, [hasArt])

  // The page works without the artwork, so leave it out if nothing is on sale or Steam doesn't answer.
  if (!isPending && !hasArt) return null
  return (
    <>
      {hasArt && (
        <div ref={ref} aria-hidden="true" className="hero">
          {slides
            // Artwork is large, so only the next one is loaded ahead.
            .filter((game) => game === current || game === next || loaded.includes(game.appId))
            .map((game) => (
              <img
                key={game.appId}
                src={game.imageUrl}
                alt=""
                data-active={game === current || undefined}
                onLoad={() => setLoaded((ids) => [...ids, game.appId])}
                onError={() => setFailed((ids) => [...ids, game.appId])}
                className="hero-art"
              />
            ))}
        </div>
      )}
      {/* Reserved while loading too, so the page doesn't jump when the artwork arrives. */}
      <div ref={spaceRef} className="mx-auto grid h-32 max-w-6xl content-end justify-items-start px-4 sm:h-56">
        {slides.map((game) => (
          <a
            key={game.appId}
            href={game.storeUrl}
            target="_blank"
            rel="noreferrer"
            data-active={game === current || undefined}
            // Holds still while someone is about to click it.
            onPointerEnter={() => setIsPaused(true)}
            onPointerLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
            className="hero-title line-clamp-2 font-display text-xl font-extrabold text-ink-100 hover:text-gold-300 sm:text-3xl"
          >
            {game.name}
          </a>
        ))}
      </div>
    </>
  )
}
