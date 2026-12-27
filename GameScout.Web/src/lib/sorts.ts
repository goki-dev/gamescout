import type { StoreGame } from '../api/types'

export type SortDirection = 'asc' | 'desc'

interface SortInfo {
  /** In the sort menu. Null for the list's own order, which each list names, e.g. "Custom order". */
  label: string | null
  /** Rarest first, cheapest first and biggest discount first are what you usually want. */
  defaultDirection: SortDirection
  /** What each direction means, for the direction button. Null when the order has no direction. */
  directions: Record<SortDirection, string> | null
  /** The number games are sorted by; null goes last. Null for the list's own order. */
  value: ((game: Pick<StoreGame, 'price'>) => number | null) | null
}

const discount = ({ price }: Pick<StoreGame, 'price'>) => (price ? price.discountPercent : null)

/** Every way a list can be sorted, in menu order. Add a sort here; the menu and the sorting need no changes. */
export const SORTS = {
  custom: { label: null, defaultDirection: 'asc', directions: null, value: null },
  price: {
    label: 'Price',
    defaultDirection: 'asc',
    directions: { asc: 'Cheapest first', desc: 'Most expensive first' },
    value: ({ price }) => price?.finalCents ?? null,
  },
  discount: { label: 'Discount', defaultDirection: 'desc', directions: { asc: 'Smallest discount first', desc: 'Biggest discount first' }, value: discount },
  // Starts from the discount, so the likeliest rare games load first. GameList then sorts what has loaded with sortByRarity.
  rarity: { label: 'Rarity', defaultDirection: 'desc', directions: { asc: 'Most common first', desc: 'Rarest first' }, value: discount },
} satisfies Record<string, SortInfo>

export type SortKey = keyof typeof SORTS

export interface SortMode {
  key: SortKey
  direction: SortDirection
}

export const DEFAULT_SORT: SortMode = { key: 'custom', direction: 'asc' }

/** A saved sort, or the default when it's from an older version or was edited by hand. */
export function parseSort(stored: unknown): SortMode {
  const sort = stored as Partial<SortMode> | null
  if (sort?.key && Object.hasOwn(SORTS, sort.key) && (sort.direction === 'asc' || sort.direction === 'desc')) return sort as SortMode
  return DEFAULT_SORT
}

/**
 * Returns the items in display order. Games without a value always go last, and ties keep the custom (drag-and-drop)
 * order because Array.prototype.sort is stable and the input is already in that order.
 */
export function sortWishlist<T extends Pick<StoreGame, 'price'>>(items: T[], { key, direction }: SortMode): T[] {
  const value = (SORTS[key] as SortInfo).value
  if (!value) return items
  const sign = direction === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    const av = value(a)
    const bv = value(b)
    if (av === null || bv === null) return av === bv ? 0 : av === null ? 1 : -1
    return (av - bv) * sign
  })
}
