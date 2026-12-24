import { useState } from 'react'
import { load, save } from '../lib/storage'
import { addGuestGames, type LocalChanges, NO_CHANGES } from '../lib/wishlist'

const changesKey = (steamId: string | null) => `gamescout.wishlist.${steamId ?? 'guest'}`
const loadChanges = (steamId: string | null): LocalChanges => ({ ...NO_CHANGES, ...(load(changesKey(steamId)) as LocalChanges | null) })

/** Added, removed and reordered games, remembered in this browser per Steam ID, or for a visitor without one. */
export function useLocalChanges(steamId: string | null) {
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
