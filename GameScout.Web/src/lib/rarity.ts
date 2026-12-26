import type { GameDetails, Verdict } from '../api/types'
import { isOnSale } from './wishlist.ts'

/** Verdicts a game on sale can get, best first. Anything else, such as a history that didn't load, goes last. */
const RARITY: Verdict[] = ['BuyNow', 'EpicDeal', 'GoodDeal', 'NotEnoughData', 'Wait']

/**
 * Sorts every game that has its verdict by verdict, then by biggest discount, using only verdicts already loaded,
 * so it never asks ITAD for anything. Games still checking wait after them in load order, and move up as soon as
 * their verdicts arrive. Games that aren't on sale keep their places.
 */
export function sortByRarity(games: GameDetails[], direction: 'asc' | 'desc'): GameDetails[] {
  const verdict = (game: GameDetails) => game.insights.recommendation.verdict
  const sign = direction === 'desc' ? 1 : -1
  const rank = (game: GameDetails) => {
    const index = RARITY.indexOf(verdict(game))
    return index === -1 ? Infinity : index * sign
  }
  const discount = (game: GameDetails) => game.price?.discountPercent ?? 0

  const onSale = games.filter(isOnSale)
  const checked = onSale
    .filter((game) => verdict(game) !== 'Checking')
    .sort((a, b) => {
      const [rankA, rankB] = [rank(a), rank(b)]
      return rankA === rankB ? discount(b) - discount(a) : rankA - rankB
    })
  const queue = [...checked, ...onSale.filter((game) => verdict(game) === 'Checking')]
  return games.map((game) => (isOnSale(game) ? queue.shift()! : game))
}
