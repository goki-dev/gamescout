import type { Price, SteamWishlistItem } from '../api/types'

/** Changes made in GameScout, kept in this browser on top of the Steam wishlist. */
export interface LocalChanges {
  added: number[]
  removed: number[]
  /** Drag-and-drop order. Games that aren't in it go last. */
  order: number[]
}

export const NO_CHANGES: LocalChanges = { added: [], removed: [], order: [] }

/** Adds the games a visitor picked before entering their Steam ID. */
export function addGuestGames(changes: LocalChanges, guest: LocalChanges): LocalChanges {
  return guest.added.reduce(addGame, changes)
}

/** App ids to show, in display order. */
export function mergeWishlist(steam: SteamWishlistItem[], { added, removed, order }: LocalChanges): number[] {
  const rank = (item: SteamWishlistItem) => item.priority || Infinity
  const fromSteam = [...steam]
    .sort((a, b) => (rank(a) === rank(b) ? b.addedAt.localeCompare(a.addedAt) : rank(a) - rank(b)))
    .map((item) => item.appId)

  const hidden = new Set(removed)
  const ids = [...new Set([...fromSteam, ...added])].filter((id) => !hidden.has(id))
  const position = new Map(order.map((id, index) => [id, index]))
  const at = (id: number) => position.get(id) ?? order.length
  return ids.sort((a, b) => at(a) - at(b))
}

export function isOnSale(game: { price: Price | null }): boolean {
  return (game.price?.discountPercent ?? 0) > 0
}

/** Moves games on sale to the front, keeping the order within both groups. */
export function salesFirst<T extends { price: Price | null }>(games: T[]): T[] {
  return [...games.filter(isOnSale), ...games.filter((game) => !isOnSale(game))]
}

export function addGame(changes: LocalChanges, appId: number): LocalChanges {
  return {
    ...changes,
    added: [...changes.added.filter((id) => id !== appId), appId],
    removed: changes.removed.filter((id) => id !== appId),
  }
}

export function removeGame(changes: LocalChanges, appId: number): LocalChanges {
  return {
    added: changes.added.filter((id) => id !== appId),
    removed: [...changes.removed.filter((id) => id !== appId), appId],
    order: changes.order.filter((id) => id !== appId),
  }
}
