import { useState } from 'react'

export type ViewMode = 'cards' | 'compact'

const STORAGE_KEY = 'gamescout.viewMode'

function load(): ViewMode {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'compact' ? 'compact' : 'cards'
  } catch {
    return 'cards'
  }
}

/** The wishlist layout, remembered in this browser. */
export function useViewMode() {
  const [mode, setModeState] = useState<ViewMode>(load)

  const setMode = (next: ViewMode) => {
    setModeState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Storage unavailable (private mode); the choice just won't persist.
    }
  }

  return [mode, setMode] as const
}
