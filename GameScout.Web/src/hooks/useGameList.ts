import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { gamesQuery } from '../api/queries'
import type { StoreGame } from '../api/types'
import { isWaitingOnLimit } from '../lib/retry'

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

export interface SourceQuery {
  isPending: boolean
  error: Error | null
  fetchStatus: string
  failureReason: Error | null
  refetch: () => void
}

/** Prices for a list of games. `source` is the query that the app ids came from; null when there isn't one. */
export function useGameList(appIds: number[], source: SourceQuery | null): GameListState {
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
