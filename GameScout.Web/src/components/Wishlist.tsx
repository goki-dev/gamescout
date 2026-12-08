import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useRefreshPrices, useRemoveFromWishlist, useReorderWishlist, useWishlist } from '../hooks/useGames'
import { sortWishlist, useSortMode } from '../hooks/useSortMode'
import { useViewMode } from '../hooks/useViewMode'
import { formatRelative } from '../lib/format'
import { RefreshIcon } from './icons'
import { SortControl } from './SortControl'
import { ViewToggle } from './ViewToggle'
import { WishlistCard } from './WishlistCard'
import { CompactHeader, WishlistRow } from './WishlistRow'

export function Wishlist() {
  const wishlist = useWishlist()
  const [viewMode, setViewMode] = useViewMode()
  const [sort, setSort] = useSortMode()
  const remove = useRemoveFromWishlist()
  const reorder = useReorderWishlist()
  const refresh = useRefreshPrices()

  const sensors = useSensors(
    // A small drag distance keeps plain clicks on the handle from starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const items = wishlist.data ?? []
  const displayed = sortWishlist(items, sort)
  const ids = displayed.map((i) => i.game.appId)
  // Dragging only makes sense in custom order; when sorted by price or discount, the sort decides.
  const canDrag = sort.key === 'custom'

  const lastUpdated = items
    .map((i) => i.game.priceUpdatedAt)
    .filter((d): d is string => d !== null)
    .sort()
    .at(0)

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!canDrag || !over || active.id === over.id) return
    const from = ids.indexOf(Number(active.id))
    const to = ids.indexOf(Number(over.id))
    reorder.mutate(arrayMove(ids, from, to))
  }

  const mutationError = remove.error ?? reorder.error ?? refresh.error

  return (
    <section aria-labelledby="wishlist-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="wishlist-heading" className="text-lg font-semibold text-slate-100">
            Wishlist {items.length > 0 && <span className="text-slate-500">({items.length})</span>}
          </h2>
          {lastUpdated && <p className="text-xs text-slate-500">Prices updated {formatRelative(lastUpdated)}</p>}
        </div>
        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <SortControl sort={sort} onChange={setSort} />
            <ViewToggle mode={viewMode} onChange={setViewMode} />
            <button
              type="button"
              onClick={() => refresh.mutate()}
              disabled={refresh.isPending}
              className="inline-flex items-center gap-2 rounded-md border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:border-slate-500 hover:text-slate-100 disabled:opacity-60"
            >
              <RefreshIcon className={`size-4 ${refresh.isPending ? 'animate-spin' : ''}`} />
              {refresh.isPending ? 'Refreshing…' : 'Refresh prices'}
            </button>
          </div>
        )}
      </div>

      {mutationError && (
        <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {mutationError.message}
        </p>
      )}

      {wishlist.isPending ? (
        <ul className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-40 animate-pulse rounded-xl border border-slate-800 bg-slate-900" />
          ))}
        </ul>
      ) : wishlist.isError ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
          <p>{wishlist.error.message}</p>
          <button type="button" onClick={() => wishlist.refetch()} className="mt-3 font-medium underline">
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 px-6 py-12 text-center">
          <p className="font-medium text-slate-300">Your wishlist is empty</p>
          <p className="mt-1 text-sm text-slate-500">Search for a game above to start tracking its price.</p>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={ids} strategy={verticalListSortingStrategy} disabled={!canDrag}>
            {viewMode === 'compact' ? (
              <div className="overflow-hidden rounded-xl border border-slate-800">
                <CompactHeader />
                <ul className="divide-y divide-slate-800">
                  {displayed.map((item) => (
                    <WishlistRow
                      key={item.game.appId}
                      game={item.game}
                      canDrag={canDrag}
                      onRemove={() => remove.mutate(item.game.appId)}
                    />
                  ))}
                </ul>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {displayed.map((item) => (
                  <WishlistCard
                    key={item.game.appId}
                    game={item.game}
                    canDrag={canDrag}
                    onRemove={() => remove.mutate(item.game.appId)}
                  />
                ))}
              </ul>
            )}
          </SortableContext>
        </DndContext>
      )}
    </section>
  )
}
