import { useState } from 'react'
import { load, loadText, save } from '../lib/storage'

export type ViewMode = 'cards' | 'compact'

const STORAGE_KEY = 'gamescout.viewMode'

/** The wishlist layout, remembered in this browser. */
export function useViewMode() {
  // Older versions saved the layout as plain text, so read that too.
  const [mode, setModeState] = useState<ViewMode>(() => ((load(STORAGE_KEY) ?? loadText(STORAGE_KEY)) === 'compact' ? 'compact' : 'cards'))

  const setMode = (next: ViewMode) => {
    setModeState(next)
    save(STORAGE_KEY, next)
  }

  return [mode, setMode] as const
}
