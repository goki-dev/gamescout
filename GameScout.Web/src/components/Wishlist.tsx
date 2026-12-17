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
import { useCallback, useRef, useState } from 'react'
import { useInsights, type WishlistState } from '../hooks/useGames'
import { useLoadOnPause } from '../hooks/useLoadOnPause'
import { sortWishlist, useSortMode } from '../hooks/useSortMode'
import { useViewMode } from '../hooks/useViewMode'
import { formatRelative } from '../lib/format'
import { salesFirst } from '../lib/wishlist'
import { RefreshIcon } from './icons'
import { FreeGamesCheckbox } from './FreeGamesCheckbox'
import { LoadMore } from './LoadMore'
import { Skeletons } from './Skeletons'
import { SortControl } from './SortControl'
import { ViewToggle } from './ViewToggle'
import { WishlistCard } from './WishlistCard'
import { CompactHeader, WishlistRow } from './WishlistRow'

/** Games shown at first, and added each time the user reaches the end of the list. */
const PAGE_SIZE = 10

export function Wishlist({ wishlist }: { wishlist: WishlistState }) {
  const [viewMode, setViewMode] = useViewMode()
  const [sort, setSort] = useSortMode()
  // Not remembered on purpose: free games stay hidden until asked for on each visit.
  const [showFree, setShowFree] = useState(false)

  const sensors = useSensors(
    // A small drag distance keeps plain clicks on the handle from starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const { games, error, isRefreshing } = wishlist
  const [shownCount, setShownCount] = useState(PAGE_SIZE)
  const showMore = useCallback(() => setShownCount((count) => count + PAGE_SIZE), [])
  // Sort the whole wishlist, not just the games on screen, so nothing better is hidden further down.
  const sorted = sortWishlist(games, sort)
  const free = sorted.filter((game) => game.isFree)
  const paid = salesFirst(sorted.filter((game) => !game.isFree))
  // Free games go first, or ticking the box could seem to do nothing until the user scrolls far enough.
  const listed = showFree ? [...free, ...paid] : paid
  const displayed = useInsights(listed.slice(0, shownCount))
  const skeletonCount = Math.min(PAGE_SIZE, listed.length - displayed.length)
  const listRef = useRef<HTMLUListElement>(null)
  useLoadOnPause(listRef, `${viewMode}:${displayed.length}:${skeletonCount}`, showMore)
  // Dragging only makes sense in custom order; when sorted by price or discount, the sort decides.
  const canDrag = sort.key === 'custom'

  const lastUpdated = games
    .map((i) => i.fetchedAt)
    .sort()
    .at(0)

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!canDrag || !over || active.id === over.id) return
    // Includes hidden games, so they keep their place.
    const ids = sorted.map((game) => game.appId)
    const from = ids.indexOf(Number(active.id))
    const to = ids.indexOf(Number(over.id))
    wishlist.reorder(arrayMove(ids, from, to))
  }

  return (
    // Without overflow-anchor: none, browsers scroll to keep the skeletons in view when new games are added above
    // them, and the whole wishlist would load by itself.
    <section aria-labelledby="wishlist-heading" className="flex flex-col gap-4 [overflow-anchor:none]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="wishlist-heading" className="font-display text-xl font-bold text-ink-100">
            Wishlist {games.length > 0 && <span className="text-ink-500">({listed.length})</span>}
          </h2>
          {lastUpdated && <p className="text-xs text-ink-500">Prices updated {formatRelative(lastUpdated)}</p>}
        </div>
        {games.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <SortControl
              sort={sort}
              onChange={(next) => {
                setSort(next)
                setShownCount(PAGE_SIZE)
              }}
            />
            {free.length > 0 && (
              <FreeGamesCheckbox
                count={free.length}
                checked={showFree}
                onChange={(next) => {
                  setShowFree(next)
                  setShownCount(PAGE_SIZE)
                }}
              />
            )}
            <ViewToggle mode={viewMode} onChange={setViewMode} />
            <button
              type="button"
              onClick={() => {
                setShownCount(PAGE_SIZE)
                wishlist.refresh()
              }}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 rounded-md border border-ink-700 px-3 py-1.5 text-sm text-ink-300 hover:border-ink-500 hover:text-ink-100 disabled:opacity-60"
            >
              <RefreshIcon className={`size-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing…' : 'Refresh prices'}
            </button>
          </div>
        )}
      </div>

      {error && games.length > 0 && (
        <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error.message}
        </p>
      )}

      {wishlist.isPending ? (
        <ul className={viewMode === 'compact' ? 'divide-y divide-ink-800' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'}>
          <Skeletons count={PAGE_SIZE} compact={viewMode === 'compact'} />
        </ul>
      ) : error && games.length === 0 ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
          <p>{error.message}</p>
          <button type="button" onClick={() => wishlist.refresh()} className="mt-3 font-medium underline">
            Try again
          </button>
        </div>
      ) : games.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ink-700 px-6 py-12 text-center">
          <p className="font-medium text-ink-300">
            {wishlist.isSteamListEmpty ? "Steam didn't return any games" : 'Your wishlist is empty'}
          </p>
          <p className="mt-1 text-sm text-ink-500">
            {wishlist.isSteamListEmpty
              ? 'Your wishlist is empty or private. If it has games, set Game details to Public in your Steam privacy settings, then reload.'
              : 'Search for a game above to start tracking its price.'}
          </p>
        </div>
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
                <ul ref={listRef} className="divide-y divide-ink-800">
                  {displayed.map((item) => (
                    <WishlistRow
                      key={item.appId}
                      game={item}
                      canDrag={canDrag}
                      onRemove={() => wishlist.remove(item.appId)}
                    />
                  ))}
                  <Skeletons count={skeletonCount} compact />
                </ul>
              </div>
            ) : (
              <ul ref={listRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {displayed.map((item, index) => (
                  <WishlistCard
                    key={item.appId}
                    game={item}
                    featured={index === 0 && (item.price?.discountPercent ?? 0) > 0}
                    canDrag={canDrag}
                    onRemove={() => wishlist.remove(item.appId)}
                  />
                ))}
                <Skeletons count={skeletonCount} compact={false} />
              </ul>
            )}
          </SortableContext>
        </DndContext>
      )}

      {displayed.length < listed.length && <LoadMore shown={displayed.length} total={listed.length} onLoadMore={showMore} />}
    </section>
  )
}
