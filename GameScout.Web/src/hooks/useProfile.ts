import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import type { SteamProfile } from '../api/types'
import { load, save } from '../lib/storage'

const STORAGE_KEY = 'gamescout.profile'
const ONE_DAY = 24 * 60 * 60_000

interface SavedProfile extends SteamProfile {
  steamId: string
  savedAt: number
}

/** The user's Steam name and avatar, remembered in this browser so they show at once on the next visit. */
export function useProfile(steamId: string) {
  const saved = load(STORAGE_KEY) as SavedProfile | null
  const known = saved?.steamId === steamId ? saved : null
  return useQuery<SteamProfile>({
    queryKey: ['profile', steamId],
    queryFn: async () => {
      const profile = await api.getProfile(steamId)
      save(STORAGE_KEY, { ...profile, steamId, savedAt: Date.now() })
      return profile
    },
    staleTime: ONE_DAY,
    initialData: known ?? undefined,
    initialDataUpdatedAt: known?.savedAt,
  })
}

export function forgetProfile() {
  save(STORAGE_KEY, null)
}
