import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { WishlistItem } from '../api/types'

export const MIN_QUERY_LENGTH = 2

const keys = {
  wishlist: ['wishlist'] as const,
  search: (query: string) => ['search', query] as const,
}

export function useGameSearch(query: string) {
  const trimmed = query.trim()
  return useQuery({
    queryKey: keys.search(trimmed),
    queryFn: ({ signal }) => api.searchGames(trimmed, signal),
    enabled: trimmed.length >= MIN_QUERY_LENGTH,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  })
}

export function useWishlist() {
  return useQuery({ queryKey: keys.wishlist, queryFn: api.getWishlist })
}

export function useAddToWishlist() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.addToWishlist,
    onSuccess: (item) => {
      queryClient.setQueryData<WishlistItem[]>(keys.wishlist, (old) => (old ? [...old, item] : [item]))
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: keys.wishlist })
      queryClient.invalidateQueries({ queryKey: ['search'] })
    },
  })
}

export function useRemoveFromWishlist() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.removeFromWishlist,
    // Remove immediately; put it back if the server refuses.
    onMutate: async (appId) => {
      await queryClient.cancelQueries({ queryKey: keys.wishlist })
      const previous = queryClient.getQueryData<WishlistItem[]>(keys.wishlist)
      queryClient.setQueryData<WishlistItem[]>(keys.wishlist, (old) => old?.filter((i) => i.game.appId !== appId))
      return { previous }
    },
    onError: (_error, _appId, context) => {
      queryClient.setQueryData(keys.wishlist, context?.previous)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: keys.wishlist })
      queryClient.invalidateQueries({ queryKey: ['search'] })
    },
  })
}

export function useReorderWishlist() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.reorderWishlist,
    onMutate: async (appIds) => {
      await queryClient.cancelQueries({ queryKey: keys.wishlist })
      const previous = queryClient.getQueryData<WishlistItem[]>(keys.wishlist)
      if (previous) {
        const byId = new Map(previous.map((i) => [i.game.appId, i]))
        queryClient.setQueryData<WishlistItem[]>(
          keys.wishlist,
          appIds.flatMap((id, position) => {
            const item = byId.get(id)
            return item ? [{ ...item, position }] : []
          }),
        )
      }
      return { previous }
    },
    onError: (_error, _appIds, context) => {
      queryClient.setQueryData(keys.wishlist, context?.previous)
    },
    onSuccess: (items) => {
      queryClient.setQueryData(keys.wishlist, items)
    },
  })
}

export function useRefreshPrices() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.refreshPrices,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.wishlist }),
  })
}
