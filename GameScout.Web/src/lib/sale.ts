import type { Price } from '../api/types'

type Priced = { price: Pick<Price, 'discountPercent'> | null }

/** The current Steam discount, 0 when the game isn't on sale or has no price. */
export const discountOf = (game: Priced): number => game.price?.discountPercent ?? 0

export const isOnSale = (game: Priced): boolean => discountOf(game) > 0

/** Moves games on sale to the front, keeping the order within both groups. */
export function salesFirst<T extends Priced>(games: T[]): T[] {
  return [...games.filter(isOnSale), ...games.filter((game) => !isOnSale(game))]
}
