import type { GameDetails, Verdict } from '../api/types'
import { isOnSale } from './wishlist.ts'

/** Verdicts a game on sale can get, best first. Anything else, such as a history that didn't load, goes last. */
const RARITY: Verdict[] = ['BuyNow', 'EpicDeal', 'GoodDeal', 'NotEnoughData', 'Wait']

/**
 * Sorts every loaded game by verdict, then by biggest discount. When more games load, they're sorted in with the
 * ones above once all their verdicts are in; until then, they wait at the end as they are. Sorting only uses
 * verdicts already loaded, so it never asks ITAD for anything. Games that aren't on sale keep their places.
 */
export function sortByRarity(games: GameDetails[], direction: 'asc' | 'desc', batchSize: number): GameDetails[] {
  let ready = 0
  while (ready < games.length && !isChecking(games.slice(ready, ready + batchSize))) ready += batchSize
  return [...sortBatch(games.slice(0, ready), direction), ...games.slice(ready)]
}

function isChecking(batch: GameDetails[]): boolean {
  return batch.some((game) => isOnSale(game) && game.insights.recommendation.verdict === 'Checking')
}

function sortBatch(games: GameDetails[], direction: 'asc' | 'desc'): GameDetails[] {
  const verdict = (game: GameDetails) => game.insights.recommendation.verdict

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
