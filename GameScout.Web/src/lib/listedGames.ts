import type { StoreGame } from '../api/types'
import { sortWishlist, type SortMode } from '../hooks/useSortMode.ts'
import { salesFirst } from './wishlist.ts'

export interface ListOptions {
  sort: SortMode
  /** Every game in the list's own order: no sales first, and no hiding free games. For search results. */
  keepOrder: boolean
  showFree: boolean
}

/**
 * Which games a list shows, in order. The whole list is sorted, not just the games on screen, so nothing better is
 * hidden further down. `sorted` includes hidden games, so dragging keeps their places.
 */
export function listGames<T extends StoreGame>(games: T[], { sort, keepOrder, showFree }: ListOptions) {
  const sorted = sortWishlist(games, sort) as T[]
  const free = keepOrder ? [] : sorted.filter((game) => game.isFree)
  const paid = salesFirst(sorted.filter((game) => !game.isFree))
  // Free games go first, or ticking the box could seem to do nothing until the user scrolls far enough.
  const listed = keepOrder ? sorted : showFree ? [...free, ...paid] : paid
  return { sorted, free, listed }
}
