import { useState } from 'react'
import { parseSort, type SortMode } from '../lib/sorts'
import { load, save } from '../lib/storage'

/** A list's sort order, remembered in this browser under `storageKey`. */
export function useSortMode(storageKey: string) {
  const [sort, setSortState] = useState<SortMode>(() => parseSort(load(storageKey)))

  const setSort = (next: SortMode) => {
    setSortState(next)
    save(storageKey, next)
  }

  return [sort, setSort] as const
}
