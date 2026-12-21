import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client'
import type { Giveaway } from '../api/types'
import { formatCountdown } from '../lib/format'
import { rarityStyle } from '../lib/verdicts'
import { GiftIcon } from './icons'

const STORES = { steam: 'Steam', epic: 'Epic' } as const
type StoreFilter = 'all' | Giveaway['store']

/** Games free to keep on Steam and Epic. Asks only while `enabled`, so a closed section loads nothing. */
export function useFreeGames(enabled: boolean) {
  // The server checks hourly, so there's no point asking more often.
  return useQuery({ queryKey: ['freegames'], queryFn: api.getFreeGames, staleTime: 30 * 60_000, enabled })
}

/** How many games are free now, leaving out the upcoming ones. */
export const countFreeNow = (games: Giveaway[]) => games.filter((game) => !game.startsAt).length

/** Compact rows of free games, with a store filter when there's more than one store. */
export function FreeLootList({ wishlistIds }: { wishlistIds: number[] }) {
  const { data: games = [], isPending, isError } = useFreeGames(true)
  const [store, setStore] = useState<StoreFilter>('all')

  if (isError) return <p className="px-1 text-sm text-ink-400">Couldn't load free games. Try again later.</p>
  if (!isPending && games.length === 0) return <p className="px-1 text-sm text-ink-400">No games are free to keep right now.</p>

  const stores = [...new Set(games.map((game) => game.store))]
  const shown = store === 'all' ? games : games.filter((game) => game.store === store)

  return (
    <div style={rarityStyle('Free')}>
      {stores.length > 1 && (
        <div role="group" aria-label="Store" className="mb-1.5 flex gap-1">
          {(['all', ...stores] as StoreFilter[]).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={store === option}
              onClick={() => setStore(option)}
              className={`rounded-md px-2 py-0.5 text-xs ${store === option ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-200'}`}
            >
              {option === 'all' ? 'All' : STORES[option]}
            </button>
          ))}
        </div>
      )}
      <ul className="flex flex-col gap-0.5">
        {isPending
          ? Array.from({ length: 3 }, (_, i) => <li key={i} aria-hidden="true" className="h-12 animate-pulse rounded-md bg-ink-800/60" />)
          : shown.map((game) => (
              <FreeGameRow key={game.id} game={game} isOnWishlist={game.appId !== null && wishlistIds.includes(game.appId)} />
            ))}
      </ul>
    </div>
  )
}

function FreeGameRow({ game, isOnWishlist }: { game: Giveaway; isOnWishlist: boolean }) {
  const isUpcoming = game.startsAt !== null
  return (
    <li className={isUpcoming ? 'opacity-60 hover:opacity-100' : undefined}>
      <a href={game.url} target="_blank" rel="noreferrer" className="group flex items-center gap-2.5 rounded-md p-1 hover:bg-white/5">
        {game.imageUrl ? (
          <img src={game.imageUrl} alt="" loading="lazy" className="aspect-[460/215] w-20 shrink-0 rounded object-cover" />
        ) : (
          <span className="grid aspect-[460/215] w-20 shrink-0 place-items-center rounded bg-ink-800 text-ink-500">
            <GiftIcon className="size-4" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink-100 group-hover:text-gold-300">{game.name}</span>
          <span className="flex items-baseline gap-1.5 text-[11px] leading-tight">
            <span className="text-ink-400">{STORES[game.store]}</span>
            {isOnWishlist ? <span className="font-medium text-(--rarity)">On your wishlist</span> : <FreeWhen game={game} />}
          </span>
          {isOnWishlist && <FreeWhen game={game} />}
        </span>
        {!isUpcoming && game.regularPriceText && (
          <span className="shrink-0 text-right text-[11px] leading-tight">
            <span className="block font-bold text-(--rarity)">Free</span>
            <span className="text-ink-500 line-through">{game.regularPriceText}</span>
          </span>
        )}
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
      className={`block text-[11px] leading-tight ${!game.startsAt && countdown.urgent ? 'font-medium text-amber-300' : 'text-ink-500'}`}
    >
      {text}
    </span>
  )
}
