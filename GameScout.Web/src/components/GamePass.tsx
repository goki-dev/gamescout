import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

/** Xbox green, so the section reads as Microsoft's, not Steam's. */
export const XBOX_GREEN = '#3fae3f'

/** Game Pass lists, shared by the section and the tags on wishlist cards. The server checks every few hours. */
export const useGamePass = () => useQuery({ queryKey: ['gamepass'], queryFn: api.getGamePass, staleTime: 60 * 60_000 })
