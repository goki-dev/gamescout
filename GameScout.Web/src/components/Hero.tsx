import { useEffect, useRef, useState } from 'react'
import { type HeroGame, useHero } from '../hooks/useHero'
import { resetPointer, trackPointer } from '../lib/pointer'
import { rarityStyle } from '../lib/verdicts'
import { PriceTag } from './PriceTag'
import { SaleEnds } from './SaleEnds'
import { VerdictBadge } from './VerdictBadge'

const HEIGHT = 'h-[420px] sm:h-[460px]'

/** Full-width banner of the top Legendary drops on Steam. One is open; the others are strips that open on click. */
export function Hero() {
  const { data, isPending } = useHero()
  const [activeId, setActiveId] = useState<number | null>(null)
  const ref = useRef<HTMLElement>(null)
  const hasGames = data !== undefined && data.length > 0

  // The artwork scrolls away slower than the page.
  useEffect(() => {
    if (!hasGames) return
    const update = () => ref.current?.style.setProperty('--scrolled', `${Math.max(0, window.scrollY)}px`)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [hasGames])

  if (isPending) return <div aria-hidden="true" className={`shimmer bg-ink-900 ${HEIGHT}`} />
  // The page works without the banner, so leave it out if there are no Legendary drops or Steam doesn't answer.
  if (!hasGames) return null

  const active = data.find((item) => item.appId === activeId) ?? data[0]
  return (
    <section
      ref={ref}
      aria-label="Top Legendary drops on Steam"
      onPointerMove={trackPointer}
      onPointerLeave={resetPointer}
      className={`hero flex overflow-hidden ${HEIGHT}`}
    >
      {data.map((item) => (
        <HeroPanel key={item.appId} item={item} isOpen={item === active} onOpen={() => setActiveId(item.appId)} />
      ))}
    </section>
  )
}

function HeroPanel({ item, isOpen, onOpen }: { item: HeroGame; isOpen: boolean; onOpen: () => void }) {
  const { game } = item
  return (
    <article
      style={rarityStyle('BuyNow')}
      className={`hero-panel group relative min-w-0 overflow-hidden border-ink-950 not-first:border-l-2 ${isOpen ? 'hero-panel-open' : ''}`}
    >
      {item.heroImageUrl && <img src={item.heroImageUrl} alt="" className="hero-art" />}
      <div className={`absolute inset-0 ${isOpen ? 'hero-shade' : 'bg-ink-950/60 transition-colors group-hover:bg-ink-950/30'}`} />

      {isOpen ? (
        <div className="hero-text relative flex h-full flex-col items-start justify-center gap-3 px-5 sm:px-10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <VerdictBadge verdict="BuyNow" reason={item.reason} note={null} />
            <span className="text-xs font-medium text-ink-200">Top seller on Steam</span>
          </div>
          <h2 className="line-clamp-2 font-display text-2xl font-extrabold leading-tight text-ink-100 sm:text-5xl">{game.name}</h2>
          {item.genres.length > 0 && <p className="text-sm font-medium text-gold-300">{item.genres.join(', ')}</p>}
          <p className="line-clamp-3 text-sm leading-relaxed text-ink-200 sm:text-base">{item.description}</p>
          <PriceTag price={game.price} size="lg" />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={game.storeUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-gold-400"
            >
              View on Steam
            </a>
            <SaleEnds endsAt={game.saleEndsAt} />
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={onOpen}
          className="absolute inset-0 flex items-end justify-center pb-5 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-gold-300"
        >
          <span className="sr-only">Show </span>
          <span className="max-h-[85%] rotate-180 truncate font-display text-base font-bold text-ink-100 [writing-mode:vertical-rl] sm:text-lg">
            {game.name}
          </span>
        </button>
      )}
    </article>
  )
}
