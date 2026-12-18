import type { GameDetails, Verdict } from '../api/types'
import { isOnSale } from './wishlist.ts'

/** Verdicts a game on sale can get, best first. Anything else, such as a history that didn't load, goes last. */
const RARITY: Verdict[] = ['BuyNow', 'EpicDeal', 'GoodDeal', 'NotEnoughData', 'Wait']

/**
 * Sorts the games on sale by verdict, then by biggest discount. Other games keep their places: they can't be
 * a good deal, so their verdicts aren't loaded until they're on screen.
 */
export function sortByRarity(games: GameDetails[], direction: 'asc' | 'desc'): GameDetails[] {
  const sign = direction === 'desc' ? 1 : -1
  const rank = (game: GameDetails) => {
    const index = RARITY.indexOf(game.insights.recommendation.verdict)
    return index === -1 ? Infinity : index * sign
  }
  const discount = (game: GameDetails) => game.price?.discountPercent ?? 0

  const onSale = games.filter(isOnSale).sort((a, b) => {
    const [rankA, rankB] = [rank(a), rank(b)]
    return rankA === rankB ? discount(b) - discount(a) : rankA - rankB
  })
  return games.map((game) => (isOnSale(game) ? onSale.shift()! : game))
}
