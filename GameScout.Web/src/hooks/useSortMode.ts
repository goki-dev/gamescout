import { useState } from 'react'
import type { WishlistItem } from '../api/types'

export type SortKey = 'custom' | 'price' | 'discount'
export type SortDirection = 'asc' | 'desc'
export interface SortMode {
  key: SortKey
  direction: SortDirection
}

/** Cheapest first and biggest discount first are what you usually want. */
export const DEFAULT_DIRECTION: Record<SortKey, SortDirection> = { custom: 'asc', price: 'asc', discount: 'desc' }

const STORAGE_KEY = 'gamescout.sort'
const DEFAULT_SORT: SortMode = { key: 'custom', direction: 'asc' }

function load(): SortMode {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (['custom', 'price', 'discount'].includes(stored?.key) && ['asc', 'desc'].includes(stored?.direction)) {
      return stored as SortMode
    }
  } catch {
    // Missing or corrupt; use the default.
  }
  return DEFAULT_SORT
}

/** The wishlist sort order, remembered in this browser. */
export function useSortMode() {
  const [sort, setSortState] = useState<SortMode>(load)

  const setSort = (next: SortMode) => {
    setSortState(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Storage unavailable (private mode); the choice just won't persist.
    }
  }

  return [sort, setSort] as const
}

function sortValue(item: WishlistItem, key: SortKey): number | null {
  const price = item.game.price
  if (key === 'price') return price?.finalCents ?? null
  if (key === 'discount') return price ? price.discountPercent : null
  return item.position
}

/**
 * Returns the items in display order. Games without a price always go last, and ties keep the custom
 * (drag-and-drop) order because Array.prototype.sort is stable and the input is already in that order.
 */
export function sortWishlist(items: WishlistItem[], { key, direction }: SortMode): WishlistItem[] {
  if (key === 'custom') return items
  const sign = direction === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    const av = sortValue(a, key)
    const bv = sortValue(b, key)
    if (av === null || bv === null) return av === bv ? 0 : av === null ? 1 : -1
    return (av - bv) * sign
  })
}
