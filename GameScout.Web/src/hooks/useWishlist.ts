import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { mergeWishlist, removeGame } from '../lib/wishlist'
import { useGameList } from './useGameList'
import { useLocalChanges } from './useLocalChanges'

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
