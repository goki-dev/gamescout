import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

/** Games free to keep on Steam, Epic and GOG. Asks only while `enabled`, so a closed section loads nothing. */
export function useFreeGames(enabled: boolean) {
  // The server checks hourly, so there's no point asking more often.
  return useQuery({ queryKey: ['freegames'], queryFn: api.getFreeGames, staleTime: 30 * 60_000, enabled })
}
