import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

/** Game Pass lists, shared by the shelf and the tags on wishlist cards. The server checks every few hours. */
export const useGamePass = () => useQuery({ queryKey: ['gamepass'], queryFn: api.getGamePass, staleTime: 60 * 60_000 })
