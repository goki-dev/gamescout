import { keepPreviousData, queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { nextPriceUpdate } from '../../api/_lib/priceUpdate.js'
import { api } from '../api/client'
import type { GameDetails, PriceInsights, PricePoint, Recommendation, StoreGame } from '../api/types'
import { calculateInsights } from '../lib/insights'
import { limitConcurrency } from '../lib/limitConcurrency'
import { cachedGames, cacheGames, cacheInsights } from '../lib/priceCache'
import { isWaitingOnLimit } from '../lib/retry'
import { load, save } from '../lib/storage'
import { addGuestGames, type LocalChanges, mergeWishlist, NO_CHANGES, removeGame } from '../lib/wishlist'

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

// History is one request per game, so don't send a whole wishlist's worth at once.
const getHistory = limitConcurrency(api.getHistory, 6)
/** Histories asked for during this visit, kept in memory so the price chart reuses the verdict's download. */
const histories = new Map<string, Promise<PricePoint[]>>()

/** A game's price history: from memory if this visit already has it, otherwise from `/api/history`. */
export function loadHistory(itadId: string): Promise<PricePoint[]> {
  let history = histories.get(itadId)
  if (!history) {
    history = getHistory(itadId)
    histories.set(itadId, history)
    // A failed request isn't kept, so the next look tries again.
    history.catch(() => histories.delete(itadId))
  }
  return history
}

async function fetchInsights(game: StoreGame): Promise<PriceInsights> {
  const insights = calculateInsights(game, game.itadId && !game.isFree ? await loadHistory(game.itadId) : [])
  cacheInsights(game, insights)
  return insights
}

// Query options shared with useHero, so both use the same requests and results.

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
const FAILED = withoutInsights({ verdict: 'Failed', reason: "Couldn't load the price history. Reload the page to try again." })

const changesKey = (steamId: string | null) => `gamescout.wishlist.${steamId ?? 'guest'}`
const loadChanges = (steamId: string | null): LocalChanges => ({ ...NO_CHANGES, ...(load(changesKey(steamId)) as LocalChanges | null) })

/** Added, removed and reordered games, remembered in this browser per Steam ID, or for a visitor without one. */
function useLocalChanges(steamId: string | null) {
  const [changes, setChanges] = useState(() => loadChanges(steamId))
  const update = (next: LocalChanges) => {
    setChanges(next)
    save(changesKey(steamId), next)
  }
  return [changes, update] as const
}

/** Moves the visitor's own list into the wishlist of the Steam ID they just entered. */
export function moveGuestGames(steamId: string) {
  const guest = loadChanges(null)
  if (guest.added.length === 0) return
  save(changesKey(steamId), addGuestGames(loadChanges(steamId), guest))
  save(changesKey(null), null)
}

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

/** What GameList shows. */
export interface GameListState {
  /** In display order. Games still loading are left out. */
  games: StoreGame[]
  appIds: number[]
  isPending: boolean
  error: Error | null
  /** Steam or ITAD is limiting requests, and the list will retry by itself. */
  isWaitingOnLimit: boolean
  retry: () => void
}

interface SourceQuery {
  isPending: boolean
  error: Error | null
  fetchStatus: string
  failureReason: Error | null
  refetch: () => void
}

/** Prices for a list of games. `source` is the query that the app ids came from; null when there isn't one. */
function useGameList(appIds: number[], source: SourceQuery | null): GameListState {
  const prices = useQuery({ ...gamesQuery(appIds), enabled: appIds.length > 0, placeholderData: keepPreviousData })
  const byId = new Map(prices.data?.map((game) => [game.appId, game]))
  const games = appIds.flatMap((id) => byId.get(id) ?? [])
  // While a new list loads, the query still has the previous one's games, which may not be in this list at all.
  const isLoadingPrices = prices.isPending || (prices.isPlaceholderData && games.length === 0)

  return {
    games,
    appIds,
    isPending: (source?.isPending ?? false) || (appIds.length > 0 && isLoadingPrices),
    error: source?.error ?? prices.error,
    isWaitingOnLimit: (source !== null && isWaitingOnLimit(source)) || isWaitingOnLimit(prices),
    retry: () => {
      if (source?.error) source.refetch()
      else prices.refetch()
    },
  }
}

/** The Steam wishlist with local changes, or just the games a visitor without a Steam ID added. */
export function useWishlist(steamId: string | null) {
  const [changes, setChanges] = useLocalChanges(steamId)
  const steam = useQuery({
    queryKey: ['wishlist', steamId],
    queryFn: () => api.getWishlist(steamId!),
    enabled: steamId !== null,
  })
  const appIds = steam.data || !steamId ? mergeWishlist(steam.data ?? [], changes) : []

  return {
    list: useGameList(appIds, steamId ? steam : null),
    /** True when Steam returned nothing, which is also what a private wishlist looks like. */
    isSteamListEmpty: steam.data?.length === 0,
    remove: (appId: number) => setChanges(removeGame(changes, appId)),
    reorder: (order: number[]) => setChanges({ ...changes, order }),
  }
}

/** Steam's best-selling games that are on sale. */
export function useTopSales(): GameListState {
  const steam = useQuery(topSalesQuery)
  const list = useGameList(steam.data ?? [], steam)
  // A sale can end between Steam's list and the price check.
  return { ...list, games: list.games.filter((game) => (game.price?.discountPercent ?? 0) > 0) }
}

/** Games on Steam whose titles match. */
export function useGameSearch(query: string): GameListState {
  const steam = useQuery({
    queryKey: ['search', query],
    queryFn: ({ signal }) => api.searchGames(query, signal),
    staleTime: 10 * 60_000,
  })
  return useGameList(steam.data ?? [], steam)
}
