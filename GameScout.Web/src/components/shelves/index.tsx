import { FREE_GREEN, XBOX_GREEN } from '../../lib/colors'
import { CompassIcon, GamepadIcon, GiftIcon } from '../icons'
import { FreeLootShelf, FreeNowCount } from './FreeLootShelf'
import { ComingCount, GamePassShelf } from './GamePassShelf'
import { PicksShelf } from './PicksShelf'
import type { ShelfDefinition } from './types'

export type { ShelfContext, ShelfDefinition } from './types'

/** The Loot board's shelves, in tab order. Add a shelf here; the board needs no changes. The first is the default. */
export const SHELVES: ShelfDefinition[] = [
  { id: 'freeLoot', label: 'Free loot', icon: <GiftIcon className="size-4" style={{ color: FREE_GREEN }} />, Count: FreeNowCount, Panel: FreeLootShelf },
  { id: 'gamePass', label: 'Game Pass', icon: <GamepadIcon className="size-4" style={{ color: XBOX_GREEN }} />, Count: ComingCount, Panel: GamePassShelf },
  {
    id: 'picks',
    label: "Scout's picks",
    icon: <CompassIcon className="size-4 text-gold-300" />,
    // Picks come from the list's tags, so top sales, which has no list of its own, has none.
    isAvailable: ({ wishlistGames }) => wishlistGames.length > 0,
    Panel: PicksShelf,
  },
]
