import { useQueries } from '@tanstack/react-query'
import { useId, useState, type ReactNode } from 'react'
import { api } from '../api/client'
import type { GamePassGame, Giveaway, StoreGame, SuggestedGame } from '../api/types'
import { formatCountdown } from '../lib/format'
import { load, save } from '../lib/storage'
import { commonTags } from '../lib/suggestions'
import { rarityStyle } from '../lib/verdicts'
import { countFreeNow, FreeWhen, STORES, useFreeGames } from './FreeLoot'
import { useGamePass, XBOX_GREEN } from './GamePass'
import { ChevronDownIcon, CompassIcon, GamepadIcon, GiftIcon } from './icons'
import { ReviewScore } from './ReviewScore'

const FREE_GREEN = '#3fae7c'
const SHELF_KEY = 'gamescout.lootShelf'
const OPEN_KEY = 'gamescout.lootBoardOpen'
type ShelfName = 'freeLoot' | 'gamePass' | 'picks'

interface LootBoardProps {
  wishlistIds: number[]
  /** The list's loaded games, whose tags pick Scout's picks. Empty for top sales. */
  wishlistGames: StoreGame[]
}

/**
 * Extras above the wishlist, as one row of tiles that scrolls sideways, like a console's home screen. One shelf shows
 * at a time; hiding the board keeps it to one line. Open by default on wide screens, closed on phones.
 */
export function LootBoard({ wishlistIds, wishlistGames }: LootBoardProps) {
  const shelfId = useId()
  const hasPicks = wishlistGames.length > 0
  const [isOpen, setIsOpen] = useState(() => {
    const saved = load(OPEN_KEY)
    return typeof saved === 'boolean' ? saved : window.matchMedia('(min-width: 64rem)').matches
  })
  const [chosen, setChosen] = useState<ShelfName>(() => (load(SHELF_KEY) as ShelfName | null) ?? 'freeLoot')
  const shelf: ShelfName = chosen === 'picks' && !hasPicks ? 'freeLoot' : chosen
  // Both small requests, shared between visitors; Game Pass also tags the wishlist's cards.
  const free = useFreeGames(true)
  const gamePass = useGamePass()
  const freeNow = free.data ? countFreeNow(free.data) : null

  function choose(next: ShelfName) {
    setChosen(next)
    save(SHELF_KEY, next)
    if (!isOpen) toggle()
  }

  function toggle() {
    setIsOpen(!isOpen)
    save(OPEN_KEY, !isOpen)
  }

  const tabs: { value: ShelfName; label: string; icon: ReactNode; count: number | null }[] = [
    { value: 'freeLoot', label: 'Free loot', icon: <GiftIcon className="size-4" style={{ color: FREE_GREEN }} />, count: freeNow },
    { value: 'gamePass', label: 'Game Pass', icon: <GamepadIcon className="size-4" style={{ color: XBOX_GREEN }} />, count: gamePass.data?.coming.length ?? null },
    ...(hasPicks ? [{ value: 'picks' as const, label: "Scout's picks", icon: <CompassIcon className="size-4 text-gold-300" />, count: null }] : []),
  ]

  return (
    <section aria-labelledby={`${shelfId}-title`}>
      <div className="flex items-center gap-x-4 gap-y-2">
        <h2 id={`${shelfId}-title`} className="shrink-0 font-loot text-lg font-bold text-gold-300 [text-shadow:0_1px_6px_rgb(0_0_0/0.8)]">
          Loot board
        </h2>
        <div role="tablist" aria-label="Loot board" className="-my-1 flex min-w-0 gap-1.5 overflow-x-auto py-1">
          {tabs.map((tab) => {
            const isActive = isOpen && shelf === tab.value
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={shelfId}
                onClick={() => choose(tab.value)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  isActive
                    ? 'border-gold-300/50 bg-gold-300/10 text-ink-100'
                    : 'border-white/10 bg-ink-950/50 text-ink-300 backdrop-blur-sm hover:border-white/25 hover:text-ink-100'
                }`}
              >
                {tab.icon}
                {tab.label}
                {tab.count !== null && tab.count > 0 && <span className="text-ink-400">{tab.count}</span>}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          aria-controls={shelfId}
          className="ml-auto flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-sm text-ink-400 hover:text-ink-100"
        >
          {isOpen ? 'Hide' : 'Show'}
          <ChevronDownIcon className={`size-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {isOpen && (
        <div id={shelfId} role="tabpanel" className="mt-3">
          {shelf === 'freeLoot' && <FreeLootShelf games={free.data} isPending={free.isPending} isError={free.isError} wishlistIds={wishlistIds} />}
          {shelf === 'gamePass' && <GamePassShelf data={gamePass.data} isPending={gamePass.isPending} isError={gamePass.isError} />}
          {shelf === 'picks' && <PicksShelf games={wishlistGames} wishlistIds={wishlistIds} />}
        </div>
      )}
    </section>
  )
}

/** A row of tiles that scrolls sideways and snaps to each tile. */
function Shelf({ isPending, children, empty }: { isPending: boolean; children: ReactNode[]; empty: string }) {
  if (!isPending && children.length === 0) return <p className="text-sm text-ink-400">{empty}</p>
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2">
      {isPending
        ? Array.from({ length: 5 }, (_, i) => <li key={i} aria-hidden="true" className="aspect-[460/300] w-56 shrink-0 animate-pulse rounded-lg bg-ink-800/60 sm:w-60" />)
        : children}
    </ul>
  )
}

interface TileProps {
  href: string
  imageUrl: string | null
  fallbackIcon: ReactNode
  name: string
  /** A small label on the image, such as the store. */
  badge?: ReactNode
  isDimmed?: boolean
  children: ReactNode
}

/** A game's art with its name and one or two lines under it, the same shape on every shelf. */
function Tile({ href, imageUrl, fallbackIcon, name, badge, isDimmed = false, children }: TileProps) {
  return (
    <li className={`w-56 shrink-0 snap-start sm:w-60 ${isDimmed ? 'opacity-60 hover:opacity-100' : ''}`}>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="group block h-full overflow-hidden rounded-lg border border-white/[0.07] bg-ink-900/80 transition-colors hover:border-gold-300/50"
      >
        <div className="relative aspect-[460/215] overflow-hidden bg-ink-800">
          {imageUrl ? (
            <img src={imageUrl} alt="" loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          ) : (
            <span className="grid size-full place-items-center text-ink-500">{fallbackIcon}</span>
          )}
          {badge && <span className="absolute left-2 top-2 rounded bg-ink-950/80 px-1.5 py-0.5 text-[11px] font-medium text-ink-200 backdrop-blur-sm">{badge}</span>}
        </div>
        <div className="px-2.5 pb-2.5 pt-2">
          <p className="truncate text-sm font-medium text-ink-100 group-hover:text-gold-300">{name}</p>
          <div className="mt-0.5 text-xs leading-snug">{children}</div>
        </div>
      </a>
    </li>
  )
}

function FreeLootShelf({ games = [], isPending, isError, wishlistIds }: { games?: Giveaway[]; isPending: boolean; isError: boolean; wishlistIds: number[] }) {
  if (isError) return <p className="text-sm text-ink-400">Couldn't load free games. Try again later.</p>
  return (
    <div style={rarityStyle('Free')}>
      <Shelf isPending={isPending} empty="No games are free to keep right now.">
        {games.map((game) => {
          const isUpcoming = game.startsAt !== null
          const isOnWishlist = game.appId !== null && wishlistIds.includes(game.appId)
          return (
            <Tile key={game.id} href={game.url} imageUrl={game.imageUrl} fallbackIcon={<GiftIcon className="size-6" />} name={game.name} badge={STORES[game.store]} isDimmed={isUpcoming}>
              <p className="flex flex-wrap items-baseline gap-x-1.5">
                {!isUpcoming && <span className="font-bold text-(--rarity)">Free</span>}
                {!isUpcoming && game.regularPriceText && <span className="text-ink-500 line-through">{game.regularPriceText}</span>}
                {isOnWishlist && <span className="font-medium text-(--rarity)">On your wishlist</span>}
              </p>
              <FreeWhen game={game} />
            </Tile>
          )
        })}
      </Shelf>
    </div>
  )
}

function GamePassShelf({ data, isPending, isError }: { data?: { market: string; coming: GamePassGame[]; leaving: GamePassGame[] }; isPending: boolean; isError: boolean }) {
  if (isError) return <p className="text-sm text-ink-400">Couldn't load Game Pass. Try again later.</p>
  const tile = (game: GamePassGame, isLeaving: boolean) => {
    // Only an upcoming release date says something useful; older ones are when the game first came out.
    const release = !isLeaving && game.releaseDate ? formatCountdown(game.releaseDate) : null
    return (
      <Tile key={`${isLeaving ? 'leaving' : 'coming'}-${game.id}`} href={game.url} imageUrl={game.imageUrl} fallbackIcon={<GamepadIcon className="size-6" />} name={game.name} badge={isLeaving ? 'Leaving soon' : 'Coming'}>
        {isLeaving ? (
          <p className="text-amber-300">Leaving Game Pass soon</p>
        ) : release ? (
          <p className="text-ink-400" title={release.exact}>
            Out {release.text}
          </p>
        ) : (
          <p className="text-ink-400">Coming to Game Pass</p>
        )}
      </Tile>
    )
  }
  return (
    <>
      <Shelf isPending={isPending} empty="Nothing is coming to or leaving Game Pass right now.">
        {[...(data?.coming ?? []).map((game) => tile(game, false)), ...(data?.leaving ?? []).map((game) => tile(game, true))]}
      </Shelf>
      {data && <p className="mt-1 text-xs text-ink-500">From Xbox's {data.market} store: Microsoft doesn't publish these lists for the Philippines. Dates are release dates.</p>}
    </>
  )
}

const MAX_RELEASED = 8
const MAX_UPCOMING = 4

/**
 * Games sharing the wishlist's most common tags. The browser picks the tags; the server only ever sees a tag, so the
 * wishlist stays here and Vercel can share each tag's answer between visitors.
 */
function PicksShelf({ games, wishlistIds }: { games: StoreGame[]; wishlistIds: number[] }) {
  const tags = commonTags(games)
  const [selected, setSelected] = useState<number | null>(null)
  // One request per tag, so each chip can show its name. Steam only: no ITAD requests.
  const results = useQueries({
    queries: tags.map((tag) => ({ queryKey: ['suggest', tag.tagId], queryFn: () => api.getSuggestions(tag.tagId), staleTime: 6 * 60 * 60_000 })),
  })
  if (tags.length === 0) return <p className="text-sm text-ink-400">Scout's picks appear when at least two games on your list share a Steam tag.</p>

  const index = Math.max(0, tags.findIndex((tag) => tag.tagId === selected))
  const { data, isPending, isError } = results[index]
  const onList = new Set(wishlistIds)
  const fresh = (data?.games ?? []).filter((game) => !onList.has(game.appId))
  const shown = [...fresh.filter((g) => !g.isComingSoon).slice(0, MAX_RELEASED), ...fresh.filter((g) => g.isComingSoon).slice(0, MAX_UPCOMING)]

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <div role="group" aria-label="Tag" className="flex flex-wrap gap-1">
          {tags.map((tag, i) => (
            <button
              key={tag.tagId}
              type="button"
              aria-pressed={i === index}
              onClick={() => setSelected(tag.tagId)}
              className={`rounded-md px-2 py-0.5 text-xs ${i === index ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-200'}`}
            >
              {results[i].data?.tagName ?? '…'}
            </button>
          ))}
        </div>
        <p className="text-xs text-ink-500">{data ? `${data.tagName} is on ${tags[index].count} of your games.` : `On ${tags[index].count} of your games.`}</p>
      </div>
      {isError ? (
        <p className="text-sm text-ink-400">Couldn't load Scout's picks. Try again later.</p>
      ) : (
        <Shelf isPending={isPending} empty="Nothing new to pick for this tag.">
          {shown.map((game) => (
            <PickTile key={game.appId} game={game} />
          ))}
        </Shelf>
      )}
    </>
  )
}

function PickTile({ game }: { game: SuggestedGame }) {
  return (
    <Tile href={game.url} imageUrl={game.imageUrl} fallbackIcon={<CompassIcon className="size-6" />} name={game.name} badge={game.isComingSoon ? 'Upcoming' : undefined}>
      {game.isComingSoon ? (
        <p className="text-sky-300">Coming {game.releaseDate ?? 'soon'}</p>
      ) : (
        <>
          <ReviewScore reviews={game.reviews} short className="text-xs" />
          <p className="flex items-baseline gap-1.5">
            <span className="text-ink-200">{game.isFree ? 'Free to play' : game.priceText}</span>
            {game.discountPercent > 0 && <span className="font-semibold text-emerald-300">-{game.discountPercent}%</span>}
          </p>
        </>
      )}
    </Tile>
  )
}
