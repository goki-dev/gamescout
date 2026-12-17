import { useState } from 'react'
import { parseSteamId } from '../lib/steamId'
import { load, save } from '../lib/storage'

const STORAGE_KEY = 'gamescout.steamId'

/** The visitor's Steam ID, remembered in this browser. */
export function useSteamId() {
  const [steamId, setSteamIdState] = useState(() => parseSteamId(String(load(STORAGE_KEY) ?? '')))

  const setSteamId = (next: string | null) => {
    setSteamIdState(next)
    save(STORAGE_KEY, next)
  }
  return [steamId, setSteamId] as const
}
