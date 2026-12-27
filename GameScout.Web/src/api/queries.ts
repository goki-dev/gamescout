import { queryOptions } from '@tanstack/react-query'
import { nextPriceUpdate } from '../../api/_lib/priceUpdate.js'
import { calculateInsights } from '../lib/insights.ts'
import { loadHistory } from '../lib/historyMemory.ts'
import { cachedGames, cacheGames, cacheInsights } from '../lib/priceCache.ts'
import { api } from './client.ts'
import type { PriceInsights, StoreGame } from './types'

// Requests for games and verdicts, as TanStack Query options, shared by the lists and the hero so both use the same
// requests and results.

/** Must not exceed MAX_GAMES in api/games.js. */
const GAMES_PER_REQUEST = 50

async function fetchGames(appIds: number[]): Promise<StoreGame[]> {
  const cached = cachedGames()
  const missing = appIds.filter((id) => !cached[id])
  const batches: number[][] = []
  for (let i = 0; i < missing.length; i += GAMES_PER_REQUEST) batches.push(missing.slice(i, i + GAMES_PER_REQUEST))

  // Each batch is saved as it arrives, so if another one fails, the retry only asks for what's still missing.
  const fetchBatch = async (batch: number[]) => {
    const games = await api.getGames(batch)
    if (games.length > 0) cacheGames(games)
    return games
  }
  const fetched = (await Promise.all(batches.map(fetchBatch))).flat()

  const byId = new Map(fetched.map((game) => [game.appId, game]))
  return appIds.flatMap((id) => byId.get(id) ?? cached[id]?.game ?? [])
}

async function fetchInsights(game: StoreGame): Promise<PriceInsights> {
  const insights = calculateInsights(game, game.itadId && !game.isFree ? await loadHistory(game.itadId) : [])
  cacheInsights(game, insights)
  return insights
}

/** Steam's best-selling games that are on sale, best seller first. */
export const topSalesQuery = queryOptions({ queryKey: ['topsales'], queryFn: api.getTopSales, staleTime: 30 * 60_000 })

/** Prices for a list of games. */
export function gamesQuery(appIds: number[]) {
  // Sorted, so dragging a game doesn't count as a different list.
  const gameIds = [...appIds].sort((a, b) => a - b)
  return queryOptions({
    queryKey: ['games', gameIds],
    queryFn: () => fetchGames(gameIds),
    staleTime: ({ state }) => nextPriceUpdate(state.dataUpdatedAt) - state.dataUpdatedAt,
  })
}

/** A game's verdict. `getSaved` reads the saved games; verdicts found there are used from the first render. */
export function insightsQuery(game: StoreGame, getSaved = cachedGames) {
  return queryOptions({
    queryKey: ['insights', game.appId, game.fetchedAt],
    queryFn: () => fetchInsights(game),
    initialData: () => {
      const saved = getSaved()[game.appId]
      return saved?.game.fetchedAt === game.fetchedAt ? (saved.insights ?? undefined) : undefined
    },
    staleTime: Infinity,
  })
}
