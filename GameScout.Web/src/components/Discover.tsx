import { useId, useState, type ReactNode } from 'react'
import { load, save } from '../lib/storage'
import { countFreeNow, FreeLootList, useFreeGames } from './FreeLoot'
import { ChevronDownIcon, GiftIcon } from './icons'

const FREE_LOOT_OPEN_KEY = 'gamescout.freeLootOpen'

/** Extras beside the wishlist on wide screens. Each section can be collapsed, and loads nothing while closed. */
export function DiscoverPanel({ wishlistIds }: { wishlistIds: number[] }) {
  return (
    <aside aria-label="Discover" className="panel sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl border p-4">
      <Section title="Free loot" icon={<GiftIcon className="size-4 text-[#3fae7c]" />} storageKey={FREE_LOOT_OPEN_KEY}>
        <FreeLootList wishlistIds={wishlistIds} />
      </Section>
    </aside>
  )
}

function Section({ title, icon, storageKey, children }: { title: string; icon: ReactNode; storageKey: string; children: ReactNode }) {
  const contentId = useId()
  const [isOpen, setIsOpen] = useState(() => load(storageKey) !== false)

  function toggle() {
    setIsOpen(!isOpen)
    save(storageKey, !isOpen)
  }

  return (
    <section>
      <h2>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          aria-controls={contentId}
          className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 font-display text-base font-bold text-ink-100 hover:bg-white/5"
        >
          {icon}
          {title}
          <ChevronDownIcon className={`ml-auto size-4 text-ink-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </h2>
      {isOpen && (
        <div id={contentId} className="mt-2">
          {children}
        </div>
      )}
    </section>
  )
}

/** On smaller screens: one slim bar under the search box, closed until opened. */
export function DiscoverBar({ wishlistIds }: { wishlistIds: number[] }) {
  const contentId = useId()
  const [isOpen, setIsOpen] = useState(false)
  // One small request, shared between visitors for an hour, so the bar can say how many games are free.
  const { data: games } = useFreeGames(true)
  const freeNow = games ? countFreeNow(games) : 0

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls={contentId}
        className="flex w-full items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
      >
        <span className="font-display font-bold text-ink-100">Discover</span>
        {freeNow > 0 && (
          <span className="flex items-center gap-1 text-ink-400">
            <GiftIcon className="size-3.5 text-[#3fae7c]" />
            {freeNow} free
          </span>
        )}
        <ChevronDownIcon className={`ml-auto size-4 text-ink-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div id={contentId} className="mt-2">
          <FreeLootList wishlistIds={wishlistIds} />
        </div>
      )}
    </div>
  )
}
