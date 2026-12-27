import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { Ref } from 'react'
import type { GameDetails } from '../api/types'
import type { ViewMode } from '../hooks/useViewMode'
import { isOnSale } from '../lib/wishlist'
import { Skeletons } from './Skeletons'
import { WishlistCard } from './WishlistCard'
import { CompactHeader, WishlistRow } from './WishlistRow'

/** The large first card needs neighbors to fill the space beside it. */
const MIN_FOR_FEATURED = 3

interface SortableGamesProps {
  games: GameDetails[]
  /** Every game's id in the list's order, hidden ones too, so dragging keeps their places. */
  allIds: number[]
  /** How many games the list has in all, shown or not. */
  listedCount: number
  viewMode: ViewMode
  canDrag: boolean
  /** Placeholders for the next games, after the last one. */
  skeletonCount: number
  listRef: Ref<HTMLUListElement>
  rankOf: (appId: number) => number | undefined
  onRemove?: (appId: number) => void
  onReorder?: (appIds: number[]) => void
}

/** The games as cards or compact rows, which can be dragged into a custom order. */
export function SortableGames({ games, allIds, listedCount, viewMode, canDrag, skeletonCount, listRef, rankOf, onRemove, onReorder }: SortableGamesProps) {
  const sensors = useSensors(
    // A small drag distance keeps plain clicks on the handle from starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!onReorder || !canDrag || !over || active.id === over.id) return
    onReorder(arrayMove(allIds, allIds.indexOf(Number(active.id)), allIds.indexOf(Number(over.id))))
  }

  const removeOf = (appId: number) => onRemove && (() => onRemove(appId))

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={games.map((game) => game.appId)} strategy={viewMode === 'compact' ? verticalListSortingStrategy : rectSortingStrategy} disabled={!canDrag}>
        {viewMode === 'compact' ? (
          <div className="overflow-hidden rounded-xl border border-ink-800">
            <CompactHeader />
            <ul ref={listRef} className="relative divide-y divide-ink-800">
              {games.map((item) => (
                <WishlistRow key={item.appId} game={item} canDrag={canDrag} rank={rankOf(item.appId)} onRemove={removeOf(item.appId)} />
              ))}
              <Skeletons count={skeletonCount} compact />
            </ul>
          </div>
        ) : (
          <ul ref={listRef} className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {games.map((item, index) => (
              <WishlistCard
                key={item.appId}
                game={item}
                featured={index === 0 && listedCount >= MIN_FOR_FEATURED && isOnSale(item)}
                canDrag={canDrag}
                rank={rankOf(item.appId)}
                onRemove={removeOf(item.appId)}
              />
            ))}
            <Skeletons count={skeletonCount} compact={false} />
          </ul>
        )}
      </SortableContext>
    </DndContext>
  )
}
