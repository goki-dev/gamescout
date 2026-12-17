import { useState } from 'react'
import { load, save } from '../lib/storage'

const STORAGE_KEY = 'gamescout.showFree'

/** Whether free games are listed, remembered in this browser. Hidden by default: they have no sale to judge. */
export function useShowFree() {
  const [showFree, setShowFreeState] = useState(() => load(STORAGE_KEY) === true)

  const setShowFree = (next: boolean) => {
    setShowFreeState(next)
    save(STORAGE_KEY, next)
  }
  return [showFree, setShowFree] as const
}
