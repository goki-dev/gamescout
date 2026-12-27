import { useId, useState } from 'react'
import { load, save } from '../lib/storage'
import { ChevronDownIcon } from './icons'
import { SHELVES, type ShelfContext, type ShelfDefinition } from './shelves'

const SHELF_KEY = 'gamescout.lootShelf'
const OPEN_KEY = 'gamescout.lootBoardOpen'

/**
 * The shelves above the wishlist (SHELVES), as one row of tiles that scrolls sideways, like a console's home screen.
 * One shelf shows at a time; hiding the board keeps it to one line. Open by default on wide screens, closed on phones.
 */
export function LootBoard(context: ShelfContext) {
  const shelfId = useId()
  const [isOpen, setIsOpen] = useState(() => {
    const saved = load(OPEN_KEY)
    return typeof saved === 'boolean' ? saved : window.matchMedia('(min-width: 64rem)').matches
  })
  const [chosen, setChosen] = useState(() => load(SHELF_KEY))
  const shelves = SHELVES.filter((shelf) => shelf.isAvailable?.(context) ?? true)
  // A shelf that isn't available now, such as picks without a list, falls back to the first.
  const shelf = shelves.find(({ id }) => id === chosen) ?? shelves[0]

  function choose(next: string) {
    setChosen(next)
    save(SHELF_KEY, next)
    if (!isOpen) toggle()
  }

  function toggle() {
    setIsOpen(!isOpen)
    save(OPEN_KEY, !isOpen)
  }

  return (
    // No heading: the tabs say what each shelf holds.
    <section aria-label="Free loot, Game Pass and picks">
      <div className="flex items-center gap-x-4 gap-y-2">
        <div role="tablist" aria-label="Shelves" className="-my-1 flex min-w-0 gap-1.5 overflow-x-auto py-1">
          {shelves.map((tab) => (
            <ShelfTab key={tab.id} shelf={tab} isActive={isOpen && tab === shelf} controls={shelfId} onChoose={() => choose(tab.id)} />
          ))}
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          aria-controls={shelfId}
          className="ml-auto flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-sm text-ink-400 hover:text-ink-100"
        >
          {isOpen ? 'Hide' : 'Show'}
          <ChevronDownIcon className={`size-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {isOpen && (
        <div id={shelfId} role="tabpanel" className="mt-3">
          <shelf.Panel {...context} />
        </div>
      )}
    </section>
  )
}

interface ShelfTabProps {
  shelf: Pick<ShelfDefinition, 'label' | 'icon' | 'Count'>
  isActive: boolean
  /** The id of the panel the tab shows. */
  controls: string
  onChoose: () => void
}

function ShelfTab({ shelf: { label, icon, Count }, isActive, controls, onChoose }: ShelfTabProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      aria-controls={controls}
      onClick={onChoose}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
        isActive
          ? 'border-gold-300/50 bg-gold-300/10 text-ink-100'
          : 'border-white/10 bg-ink-950/50 text-ink-300 backdrop-blur-sm hover:border-white/25 hover:text-ink-100'
      }`}
    >
      {icon}
      {label}
      {Count && <Count />}
    </button>
  )
}
