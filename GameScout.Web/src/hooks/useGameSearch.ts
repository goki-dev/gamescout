import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { type GameListState, useGameList } from './useGameList'

/** Games on Steam whose titles match. */
export function useGameSearch(query: string): GameListState {
  const steam = useQuery({
    queryKey: ['search', query],
    queryFn: ({ signal }) => api.searchGames(query, signal),
    staleTime: 10 * 60_000,
  })
  return useGameList(steam.data ?? [], steam)
}
