import type { ComponentType, ReactNode } from 'react'
import type { StoreGame } from '../../api/types'

/** What the board knows about the list below it. Each shelf uses what it needs. */
export interface ShelfContext {
  wishlistIds: number[]
  /** The list's loaded games, whose tags pick Scout's picks. Empty for top sales. */
  wishlistGames: StoreGame[]
}

/** One shelf on the Loot board: its tab and what shows when the tab is chosen. */
export interface ShelfDefinition {
  id: string
  label: string
  icon: ReactNode
  /** A number beside the label, such as how many games are free now. Renders nothing when there's none. */
  Count?: ComponentType
  /** Leave out to always show the shelf. */
  isAvailable?: (context: ShelfContext) => boolean
  Panel: ComponentType<ShelfContext>
}
