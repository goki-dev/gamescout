import type { GameDetails, Verdict } from '../api/types'
import { isOnSale } from './wishlist.ts'

/** Verdicts a game on sale can get, best first. Anything else, such as a history that didn't load, goes last. */
const RARITY: Verdict[] = ['BuyNow', 'EpicDeal', 'GoodDeal', 'NotEnoughData', 'Wait']

/**
 * Sorts each batch of games by verdict, then by biggest discount, once all its verdicts are in. Batches don't mix,
 * so loading more never moves the games above. Games that aren't on sale keep their places.
 */
export function sortByRarity(games: GameDetails[], direction: 'asc' | 'desc', batchSize: number): GameDetails[] {
  const sorted: GameDetails[] = []
  for (let i = 0; i < games.length; i += batchSize) sorted.push(...sortBatch(games.slice(i, i + batchSize), direction))
  return sorted
}

function sortBatch(games: GameDetails[], direction: 'asc' | 'desc'): GameDetails[] {
  const verdict = (game: GameDetails) => game.insights.recommendation.verdict
  if (games.some((game) => isOnSale(game) && verdict(game) === 'Checking')) return games

  const sign = direction === 'desc' ? 1 : -1
  const rank = (game: GameDetails) => {
    const index = RARITY.indexOf(verdict(game))
    return index === -1 ? Infinity : index * sign
  }
  const discount = (game: GameDetails) => game.price?.discountPercent ?? 0

  const onSale = games.filter(isOnSale).sort((a, b) => {
    const [rankA, rankB] = [rank(a), rank(b)]
    return rankA === rankB ? discount(b) - discount(a) : rankA - rankB
  })
  return games.map((game) => (isOnSale(game) ? onSale.shift()! : game))
}
