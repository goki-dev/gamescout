import { keepPreviousData, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client'
import type { GameDetails, PriceInsights, Recommendation, StoreGame } from '../api/types'
import { calculateInsights } from '../lib/insights'
import { limitConcurrency } from '../lib/limitConcurrency'
import { cachedGames, cacheGames, cacheInsights, clearPriceCache, nextPriceUpdate } from '../lib/priceCache'
import { load, save } from '../lib/storage'
import { addGame, type LocalChanges, mergeWishlist, NO_CHANGES, removeGame } from '../lib/wishlist'

export const MIN_QUERY_LENGTH = 2

/** Must not exceed MAX_GAMES in api/games.js. */
const GAMES_PER_REQUEST = 50

export function useGameSearch(query: string) {
  const trimmed = query.trim()
  return useQuery({
    queryKey: ['search', trimmed],
    queryFn: ({ signal }) => api.searchGames(trimmed, signal),
    enabled: trimmed.length >= MIN_QUERY_LENGTH,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  })
}

async function fetchGames(appIds: number[]): Promise<StoreGame[]> {
  const cached = cachedGames()
  const missing = appIds.filter((id) => !cached[id])
  const batches: number[][] = []
  for (let i = 0; i < missing.length; i += GAMES_PER_REQUEST) batches.push(missing.slice(i, i + GAMES_PER_REQUEST))

  const fetched = (await Promise.all(batches.map(api.getGames))).flat()
  if (fetched.length > 0) cacheGames(fetched)

  const byId = new Map(fetched.map((game) => [game.appId, game]))
  return appIds.flatMap((id) => byId.get(id) ?? cached[id]?.game ?? [])
}

// History is one request per game, so don't send a whole wishlist's worth at once.
const getHistory = limitConcurrency(api.getHistory, 6)

async function fetchInsights(game: StoreGame): Promise<PriceInsights> {
  const cached = cachedGames()[game.appId]
  if (cached?.insights && cached.game.fetchedAt === game.fetchedAt) return cached.insights

  const insights = calculateInsights(game, game.itadId && !game.isFree ? await getHistory(game.itadId) : [])
  cacheInsights(game, insights)
  return insights
}

function withoutInsights(recommendation: Recommendation): PriceInsights {
  return {
    currency: null,
    allTimeLow: null,
    low12Months: null,
    low6Months: null,
    lastSale: null,
    historyStartsAt: null,
    hasLimitedHistory: false,
    recommendation,
  }
}
const CHECKING = withoutInsights({ verdict: 'Checking', reason: 'Checking the price history…' })
const FAILED = withoutInsights({ verdict: 'Failed', reason: "Couldn't load the price history. Refresh prices to try again." })

/** Added, removed and reordered games, remembered in this browser per Steam ID. */
function useLocalChanges(steamId: string) {
  const key = `gamescout.wishlist.${steamId}`
  const [changes, setChanges] = useState<LocalChanges>(() => ({ ...NO_CHANGES, ...(load(key) as LocalChanges | null) }))
  const update = (next: LocalChanges) => {
    setChanges(next)
    save(key, next)
  }
  return [changes, update] as const
}

/**
 * Adds verdicts to the games on screen, filling in as they load. Only pass the games being shown: each one
 * costs an ITAD request, while prices for the whole wishlist take just a few.
 */
export function useInsights(games: StoreGame[]): GameDetails[] {
  const insights = useQueries({
    queries: games.map((game) => ({
      queryKey: ['insights', game.appId, game.fetchedAt],
      queryFn: () => fetchInsights(game),
      staleTime: Infinity,
    })),
  })
  return games.map((game, i) => ({
    ...game,
    insights: insights[i].data ?? (insights[i].isError ? FAILED : CHECKING),
  }))
}

/** The user's whole Steam wishlist with local changes and prices. */
export function useWishlist(steamId: string) {
  const queryClient = useQueryClient()
  const [changes, setChanges] = useLocalChanges(steamId)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const steam = useQuery({ queryKey: ['wishlist', steamId], queryFn: () => api.getWishlist(steamId) })
  const appIds = steam.data ? mergeWishlist(steam.data, changes) : []

  // Sorted, so dragging a game doesn't count as a different list.
  const gameIds = [...appIds].sort((a, b) => a - b)
  const games = useQuery({
    queryKey: ['games', gameIds],
    queryFn: () => fetchGames(gameIds),
    enabled: appIds.length > 0,
    staleTime: ({ state }) => nextPriceUpdate(state.dataUpdatedAt) - state.dataUpdatedAt,
    placeholderData: keepPreviousData,
  })

  const byId = new Map(games.data?.map((game) => [game.appId, game]))

  return {
    games: appIds.flatMap((id) => byId.get(id) ?? []),
    appIds,
    isPending: steam.isPending || (appIds.length > 0 && games.isPending),
    /** True when Steam returned nothing, which is also what a private wishlist looks like. */
    isSteamListEmpty: steam.data?.length === 0,
    error: steam.error ?? games.error,
    isRefreshing,
    add: (appId: number) => setChanges(addGame(changes, appId)),
    remove: (appId: number) => setChanges(removeGame(changes, appId)),
    reorder: (order: number[]) => setChanges({ ...changes, order }),
    /** Ignores the saved prices and fetches everything again. */
    refresh: async () => {
      setIsRefreshing(true)
      clearPriceCache()
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wishlist', steamId] }),
        queryClient.invalidateQueries({ queryKey: ['games'] }),
      ])
      setIsRefreshing(false)
    },
  }
}

export type WishlistState = ReturnType<typeof useWishlist>
