import { useState } from 'react'
import type { StoreGame } from '../api/types'
import { load, save } from '../lib/storage'

export type SortKey = 'custom' | 'rarity' | 'price' | 'discount'
export type SortDirection = 'asc' | 'desc'
export interface SortMode {
  key: SortKey
  direction: SortDirection
}

/** Rarest first, cheapest first and biggest discount first are what you usually want. */
export const DEFAULT_DIRECTION: Record<SortKey, SortDirection> = {
  custom: 'asc',
  rarity: 'desc',
  price: 'asc',
  discount: 'desc',
}

const DEFAULT_SORT: SortMode = { key: 'custom', direction: 'asc' }

function loadSort(storageKey: string): SortMode {
  const stored = load(storageKey) as Partial<SortMode> | null
  // Saved by an older version, or edited by hand: fall back to the default.
  if (stored?.key && Object.hasOwn(DEFAULT_DIRECTION, stored.key) && (stored.direction === 'asc' || stored.direction === 'desc')) {
    return stored as SortMode
  }
  return DEFAULT_SORT
}

/** A list's sort order, remembered in this browser under `storageKey`. */
export function useSortMode(storageKey: string) {
  const [sort, setSortState] = useState<SortMode>(() => loadSort(storageKey))

  const setSort = (next: SortMode) => {
    setSortState(next)
    save(storageKey, next)
  }

  return [sort, setSort] as const
}

function sortValue(item: StoreGame, key: SortKey): number | null {
  const price = item.price
  if (key === 'price') return price?.finalCents ?? null
  if (key === 'discount' || key === 'rarity') return price ? price.discountPercent : null
  return null
}

/**
 * Returns the items in display order. Games without a price always go last, and ties keep the custom
 * (drag-and-drop) order because Array.prototype.sort is stable and the input is already in that order. Rarity
 * starts from the discount, so the likeliest rare games load first. GameList then sorts what has loaded with sortByRarity.
 */
export function sortWishlist(items: StoreGame[], { key, direction }: SortMode): StoreGame[] {
  if (key === 'custom') return items
  const sign = direction === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    const av = sortValue(a, key)
    const bv = sortValue(b, key)
    if (av === null || bv === null) return av === bv ? 0 : av === null ? 1 : -1
    return (av - bv) * sign
  })
}
