import { useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { api } from '../api/client'
import type { Giveaway } from '../api/types'
import { formatCountdown } from '../lib/format'
import { load, save } from '../lib/storage'
import { rarityStyle } from '../lib/verdicts'
import { ChevronDownIcon, GiftIcon } from './icons'
import { ReviewScore } from './ReviewScore'

const OPEN_KEY = 'gamescout.freeLootOpen'
const STORES = { steam: 'Steam', epic: 'Epic' } as const
type StoreFilter = 'all' | Giveaway['store']

/** Games free to keep on Steam and Epic, in a row that scrolls sideways. Hidden when there are none. */
export function FreeLoot({ wishlistIds }: { wishlistIds: number[] }) {
  const headingId = useId()
  // The server checks hourly, so there's no point asking more often.
  const { data: games = [], isPending } = useQuery({ queryKey: ['freegames'], queryFn: api.getFreeGames, staleTime: 30 * 60_000 })
  const [isOpen, setIsOpen] = useState(() => load(OPEN_KEY) !== false)
  const [store, setStore] = useState<StoreFilter>('all')

  if (!isPending && games.length === 0) return null
  const stores = [...new Set(games.map((game) => game.store))]
  const shown = store === 'all' ? games : games.filter((game) => game.store === store)
  const freeNow = games.filter((game) => !game.startsAt).length

  function toggle() {
    setIsOpen(!isOpen)
    save(OPEN_KEY, !isOpen)
  }

  return (
    <section aria-labelledby={headingId} style={rarityStyle('Free')} className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id={headingId}>
          <button type="button" onClick={toggle} aria-expanded={isOpen} className="flex items-center gap-2 font-display font-bold text-ink-100">
            <GiftIcon className="size-4 text-(--rarity)" />
            Free loot {!isPending && <span className="text-ink-500">({freeNow})</span>}
            <ChevronDownIcon className={`size-4 text-ink-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        </h2>
        {isOpen && stores.length > 1 && (
          <div role="group" aria-label="Store" className="ml-auto flex gap-1">
            {(['all', ...stores] as StoreFilter[]).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={store === option}
                onClick={() => setStore(option)}
                className={`rounded-md px-2.5 py-1 text-xs ${store === option ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-200'}`}
              >
                {option === 'all' ? 'All' : STORES[option]}
              </button>
            ))}
          </div>
        )}
      </div>

      {isOpen && (
        <ul className="-mx-1 mt-2 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
          {isPending
            ? Array.from({ length: 4 }, (_, i) => (
                <li key={i} aria-hidden="true" className="h-36 w-52 shrink-0 animate-pulse rounded-lg bg-ink-800/60" />
              ))
            : shown.map((game) => (
                <FreeGameCard key={game.id} game={game} isOnWishlist={game.appId !== null && wishlistIds.includes(game.appId)} />
              ))}
        </ul>
      )}
    </section>
  )
}

function FreeGameCard({ game, isOnWishlist }: { game: Giveaway; isOnWishlist: boolean }) {
  const isUpcoming = game.startsAt !== null
  return (
    <li className={`w-52 shrink-0 snap-start ${isUpcoming ? 'opacity-60 hover:opacity-100' : ''}`}>
      <a
        href={game.url}
        target="_blank"
        rel="noreferrer"
        className="group flex h-full flex-col overflow-hidden rounded-lg border border-[color-mix(in_srgb,var(--rarity)_45%,transparent)] bg-ink-900 hover:border-(--rarity)"
      >
        <div className="relative">
          {game.imageUrl ? (
            <img src={game.imageUrl} alt="" loading="lazy" className="aspect-[460/215] w-full object-cover" />
          ) : (
            <div className="grid aspect-[460/215] w-full place-items-center bg-ink-800 text-ink-500">
              <GiftIcon className="size-8" />
            </div>
          )}
          <span className="absolute left-1.5 top-1.5 rounded bg-ink-950/80 px-1.5 py-0.5 text-[11px] font-medium text-ink-100">
            {STORES[game.store]}
          </span>
          {isOnWishlist && (
            <span className="absolute right-1.5 top-1.5 rounded bg-(--rarity) px-1.5 py-0.5 text-[11px] font-medium text-ink-950">
              On your wishlist
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-0.5 p-2.5">
          <p className="truncate text-sm font-semibold text-ink-100 group-hover:text-gold-300">{game.name}</p>
          <ReviewScore reviews={game.reviews} short className="text-[11px]" />
          <p className="mt-auto flex items-baseline gap-1.5 pt-1 text-sm">
            <span className="font-bold text-(--rarity)">Free</span>
            {game.regularPriceText && <span className="text-xs text-ink-500 line-through">{game.regularPriceText}</span>}
          </p>
          <FreeWhen game={game} />
        </div>
      </a>
    </li>
  )
}

/** "Free until Dec 23", "Ends in 9h" or "Free in 2 days", with the exact time on hover. */
function FreeWhen({ game }: { game: Giveaway }) {
  const countdown = formatCountdown(game.startsAt ?? game.endsAt ?? '')
  if (!countdown) return null
  const isRelative = countdown.text.startsWith('in ')
  const text = game.startsAt
    ? isRelative ? `Free ${countdown.text}` : `Free from ${countdown.text}`
    : isRelative ? `Ends ${countdown.text}` : `Free until ${countdown.text}`
  return (
    <span
      title={`${game.startsAt ? 'Free from' : 'Free until'} ${countdown.exact}`}
      className={`text-[11px] leading-tight ${!game.startsAt && countdown.urgent ? 'font-medium text-amber-300' : 'text-ink-500'}`}
    >
      {text}
    </span>
  )
}
