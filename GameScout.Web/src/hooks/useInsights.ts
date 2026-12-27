import { useQueries } from '@tanstack/react-query'
import { insightsQuery } from '../api/queries'
import type { GameDetails, PriceInsights, Recommendation, StoreGame } from '../api/types'
import { cachedGames } from '../lib/priceCache'
import { isWaitingOnLimit } from '../lib/retry'

function withoutInsights(recommendation: Recommendation): PriceInsights {
  return {
    currency: null,
    allTimeLow: null,
    low12Months: null,
    biggerDiscountEndedAt: null,
    lastSale: null,
    historyStartsAt: null,
    hasLimitedHistory: false,
    recommendation,
  }
}
const CHECKING = withoutInsights({ verdict: 'Checking', reason: 'Checking the price history…' })
const FAILED = withoutInsights({ verdict: 'Failed', reason: "Couldn't load the price history. Reload the page to try again." })

/**
 * Adds verdicts to games, filling in as they load. Only pass the games that need one: each costs an ITAD request,
 * while prices for the whole wishlist take just a few. Each game retries on its own.
 */
export function useInsights(games: StoreGame[]): { games: GameDetails[]; isWaitingOnLimit: boolean } {
  // Read once per render, not once per game.
  let saved: ReturnType<typeof cachedGames> | undefined
  const insights = useQueries({ queries: games.map((game) => insightsQuery(game, () => (saved ??= cachedGames()))) })
  return {
    games: games.map((game, i) => ({
      ...game,
      insights: insights[i].data ?? (insights[i].isError ? FAILED : CHECKING),
    })),
    isWaitingOnLimit: insights.some(isWaitingOnLimit),
  }
}
