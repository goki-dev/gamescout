import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, rectSortingStrategy, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { type CSSProperties, type ReactNode, useCallback, useId, useRef, useState } from 'react'
import { type GameListState, useInsights } from '../hooks/useGames'
import { useReorderAnimation } from '../hooks/useReorderAnimation'
import { useSettledOrder } from '../hooks/useSettledOrder'
import { useLoadOnPause } from '../hooks/useLoadOnPause'
import { stretchOf, usePullToLoad } from '../hooks/usePullToLoad'
import { sortWishlist, useSortMode } from '../hooks/useSortMode'
import type { ViewMode } from '../hooks/useViewMode'
import { formatRelative } from '../lib/format'
import { sortByRarity } from '../lib/rarity'
import { isOnSale, salesFirst } from '../lib/wishlist'
import { FreeGamesCheckbox } from './FreeGamesCheckbox'
import { LoadMore } from './LoadMore'
import { PullToLoad } from './PullToLoad'
import { Skeletons } from './Skeletons'
import { SortControl } from './SortControl'
import { ViewToggle } from './ViewToggle'
import { WishlistCard } from './WishlistCard'
import { CompactHeader, WishlistRow } from './WishlistRow'

/** Games shown at first, and added each time the user reaches the end of the list. */
const PAGE_SIZE = 10

/** Follows the pull closely, then springs back with a small bounce once it's let go. */
function stretchClasses(isPulling: boolean) {
  const motion = isPulling ? 'motion-safe:duration-150 motion-safe:ease-out' : 'motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.34,1.56,0.64,1)]'
  return `motion-safe:translate-y-(--stretch) motion-safe:transition-[translate] ${motion}`
}
/** How long the rarity order waits for verdicts to stop arriving before cards move. */
const SETTLE_MS = 600

/** The large first card needs neighbors to fill the space beside it. */
const MIN_FOR_FEATURED = 3

interface GameListProps {
  title: string
  /** A line under the title. */
  note?: string
  list: GameListState
  /** Where the sort order is remembered. */
  sortKey: string
  /** Name of the order the games come in, e.g. "Custom order". */
  orderLabel: string
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  /** Leave out to hide the remove buttons. */
  onRemove?: (appId: number) => void
  /** Leave out to turn off dragging. */
  onReorder?: (appIds: number[]) => void
  /** Number each game by its place in the list's own order, e.g. Steam's best sellers. */
  showRank?: boolean
  /** Show every game in the list's own order: no sales first, and no hiding free games. For search results. */
  keepOrder?: boolean
  /** How many games show before loading more; then PAGE_SIZE more at a time. */
  firstPage?: number
  /**
   * How more games load: 'pause' when the next placeholders stay on screen for a moment, 'pull' when the visitor
   * scrolls past the bottom like a rubber band.
   */
  loadMore?: 'pause' | 'pull'
  /** Shown when there are no games. */
  empty: ReactNode
}

/** Games with prices and verdicts, loaded a page at a time: the wishlist or Steam's top sales. */
export function GameList({
  title,
  note,
  list,
  sortKey,
  orderLabel,
  viewMode,
  onViewModeChange,
  onRemove,
  onReorder,
  showRank = false,
  keepOrder = false,
  firstPage = PAGE_SIZE,
  loadMore = 'pause',
  empty,
}: GameListProps) {
  const headingId = useId()
  const [sort, setSort] = useSortMode(sortKey)
  // Not remembered on purpose: free games stay hidden until asked for on each visit.
  const [showFree, setShowFree] = useState(false)

  const sensors = useSensors(
    // A small drag distance keeps plain clicks on the handle from starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const { games, error } = list
  const [shownCount, setShownCount] = useState(firstPage)
  const showMore = useCallback(() => setShownCount((count) => count + PAGE_SIZE), [])
  // Sort the whole list, not just the games on screen, so nothing better is hidden further down.
  const sorted = sortWishlist(games, sort)
  const free = keepOrder ? [] : sorted.filter((game) => game.isFree)
  const paid = salesFirst(sorted.filter((game) => !game.isFree))
  // Free games go first, or ticking the box could seem to do nothing until the user scrolls far enough.
  const listed = keepOrder ? sorted : showFree ? [...free, ...paid] : paid
  const insights = useInsights(listed.slice(0, shownCount))
  // Sorts only what's loaded, using verdicts already in memory: checking the whole list would cost an ITAD request
  // per game. New verdicts are sorted in with the rest once they stop arriving, so cards move once, not per verdict.
  const isRarity = sort.key === 'rarity'
  const displayed = useSettledOrder(isRarity ? sortByRarity(insights.games, sort.direction) : insights.games, SETTLE_MS, isRarity)
  const isWaitingOnLimit = list.isWaitingOnLimit || insights.isWaitingOnLimit
  // Placeholders for the next games are what loads them on a pause, so the rubber band shows none.
  const skeletonCount = loadMore === 'pause' ? Math.min(PAGE_SIZE, listed.length - displayed.length) : 0
  const listRef = useRef<HTMLUListElement>(null)
  // Dragging only makes sense in custom order; with any other sort, the sort decides.
  const canDrag = onReorder !== undefined && sort.key === 'custom'
  useLoadOnPause(listRef, `${viewMode}:${displayed.length}:${skeletonCount}`, showMore)
  const pull = usePullToLoad(loadMore === 'pull' && displayed.length < listed.length, showMore)
  // Cards slide to their new places when the sort moves them, instead of jumping.
  useReorderAnimation(listRef, displayed.map((game) => game.appId).join(','), !canDrag)
  // The same number whatever the sort, so sorting by price still shows each game's place among the best sellers.
  const rankOf = (appId: number) => (showRank ? list.appIds.indexOf(appId) + 1 || undefined : undefined)

  const lastUpdated = games
    .map((i) => i.fetchedAt)
    .sort()
    .at(0)

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!onReorder || !canDrag || !over || active.id === over.id) return
    // Includes hidden games, so they keep their place.
    const ids = sorted.map((game) => game.appId)
    const from = ids.indexOf(Number(active.id))
    const to = ids.indexOf(Number(over.id))
    onReorder(arrayMove(ids, from, to))
  }

  return (
    // Without overflow-anchor: none, browsers scroll to keep the skeletons in view when new games are added above
    // them, and the whole list would load by itself.
    <section
      aria-labelledby={headingId}
      // Rubber band: while the visitor pulls past the bottom, the whole list slides up; letting go springs it back.
      style={loadMore === 'pull' ? ({ '--stretch': `${-stretchOf(pull)}px` } as CSSProperties) : undefined}
      className={`group/list flex flex-col gap-4 [overflow-anchor:none] ${loadMore === 'pull' ? stretchClasses(pull > 0) : ''}`}
    >
      {/* A rule under the title and controls separates them from the games, with no box around them. */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.07] pb-3">
        <div>
          <h2 id={headingId} className="font-display text-xl font-bold text-ink-100">
            {title} {games.length > 0 && <span className="text-ink-500">({listed.length})</span>}
          </h2>
          {note && <p className="text-sm text-ink-400">{note}</p>}
          {lastUpdated && <p className="text-xs text-ink-500">Prices updated {formatRelative(lastUpdated)}</p>}
        </div>
        {games.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <SortControl
              sort={sort}
              customLabel={orderLabel}
              onChange={(next) => {
                setSort(next)
                setShownCount(firstPage)
              }}
            />
            {free.length > 0 && (
              <FreeGamesCheckbox
                count={free.length}
                checked={showFree}
                onChange={(next) => {
                  setShowFree(next)
                  setShownCount(firstPage)
                }}
              />
            )}
            <ViewToggle mode={viewMode} onChange={onViewModeChange} />
          </div>
        )}
      </div>

      {isWaitingOnLimit && (
        <p role="status" className="rounded-md border border-gold-400/30 bg-gold-400/10 px-3 py-2 text-sm text-gold-300">
          Busy right now, retrying shortly. Prices and verdicts will fill in by themselves.
        </p>
      )}

      {error && games.length > 0 && (
        <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error.message}
        </p>
      )}

      {list.isPending ? (
        <ul className={viewMode === 'compact' ? 'divide-y divide-ink-800' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'}>
          <Skeletons count={Math.min(firstPage, list.appIds.length || firstPage)} compact={viewMode === 'compact'} />
        </ul>
      ) : error && games.length === 0 ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
          <p>{error.message}</p>
          <button type="button" onClick={list.retry} className="mt-3 font-medium underline">
            Try again
          </button>
        </div>
      ) : games.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ink-700 px-6 py-12 text-center">{empty}</div>
      ) : listed.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-700 px-6 py-12 text-center text-sm text-ink-400">
          Every game here is free. Tick "Show free games" to see them.
        </p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={displayed.map((game) => game.appId)} strategy={viewMode === 'compact' ? verticalListSortingStrategy : rectSortingStrategy} disabled={!canDrag}>
            {viewMode === 'compact' ? (
              <div className="overflow-hidden rounded-xl border border-ink-800">
                <CompactHeader />
                <ul ref={listRef} className="relative divide-y divide-ink-800">
                  {displayed.map((item) => (
                    <WishlistRow
                      key={item.appId}
                      game={item}
                      canDrag={canDrag}
                      rank={rankOf(item.appId)}
                      onRemove={onRemove && (() => onRemove(item.appId))}
                    />
                  ))}
                  <Skeletons count={skeletonCount} compact />
                </ul>
              </div>
            ) : (
              <ul ref={listRef} className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {displayed.map((item, index) => (
                  <WishlistCard
                    key={item.appId}
                    game={item}
                    featured={index === 0 && listed.length >= MIN_FOR_FEATURED && isOnSale(item)}
                    canDrag={canDrag}
                    rank={rankOf(item.appId)}
                    onRemove={onRemove && (() => onRemove(item.appId))}
                  />
                ))}
                <Skeletons count={skeletonCount} compact={false} />
              </ul>
            )}
          </SortableContext>
        </DndContext>
      )}

      {displayed.length < listed.length &&
        (loadMore === 'pull' ? (
          <PullToLoad shown={displayed.length} total={listed.length} step={PAGE_SIZE} pull={pull} onLoadMore={showMore} />
        ) : (
          <LoadMore shown={displayed.length} total={listed.length} onLoadMore={showMore} />
        ))}
    </section>
  )
}
