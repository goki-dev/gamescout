import { useId, useState, type ReactNode } from 'react'
import type { StoreGame } from '../api/types'
import { load, save } from '../lib/storage'
import { countFreeNow, FreeLootList, useFreeGames } from './FreeLoot'
import { GamePassList, XBOX_GREEN } from './GamePass'
import { ChevronDownIcon, CompassIcon, GamepadIcon, GiftIcon, SparkleIcon } from './icons'
import { SuggestionsList } from './Suggestions'

const FREE_GREEN = '#3fae7c'
type Extra = 'freeLoot' | 'gamePass' | 'forYou'

interface DiscoverProps {
  wishlistIds: number[]
  /** The list's loaded games, whose tags pick the suggestions. Empty for top sales. */
  wishlistGames: StoreGame[]
}

/** Side quests: extras beside the wishlist, the main quest. On wide screens, each in its own panel. Each can be collapsed, and loads nothing while closed. */
export function DiscoverPanel({ wishlistIds, wishlistGames }: DiscoverProps) {
  return (
    <aside aria-label="Side quests" className="sticky top-4 flex max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-y-auto overscroll-contain">
      <Section title="Free loot" icon={<GiftIcon className="size-4" style={{ color: FREE_GREEN }} />} storageKey="gamescout.freeLootOpen">
        <FreeLootList wishlistIds={wishlistIds} />
      </Section>
      <Section title="Game Pass" icon={<GamepadIcon className="size-4" style={{ color: XBOX_GREEN }} />} storageKey="gamescout.gamePassOpen">
        <GamePassList />
      </Section>
      {wishlistGames.length > 0 && (
        <Section title="Scout's picks" icon={<CompassIcon className="size-4 text-gold-300" />} storageKey="gamescout.scoutsPicksOpen">
          <SuggestionsList games={wishlistGames} wishlistIds={wishlistIds} />
        </Section>
      )}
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
    <section className="panel shrink-0 rounded-xl border p-4">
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

/** On smaller screens: one slim bar under the search box, closed until opened, showing one extra at a time. */
export function DiscoverBar({ wishlistIds, wishlistGames }: DiscoverProps) {
  const contentId = useId()
  const [isOpen, setIsOpen] = useState(false)
  const [extra, setExtra] = useState<Extra>('freeLoot')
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
        // A gold outline and glow drawn inside the bar, so it stands out without changing size.
        className="flex w-full items-center gap-2 rounded-lg bg-linear-to-r from-gold-300/15 via-gold-300/5 to-white/5 px-3 py-2 text-sm shadow-[inset_0_0_0_1px_rgb(247_210_122/0.35)] transition-[background-color,box-shadow] hover:bg-gold-300/10 hover:shadow-[inset_0_0_0_1px_rgb(247_210_122/0.6)]"
      >
        <SparkleIcon className="size-4 text-gold-300" />
        <span className="font-display font-bold text-gold-300">Side quests</span>
        {freeNow > 0 && (
          <span className="flex items-center gap-1 text-ink-200">
            <GiftIcon className="size-3.5" style={{ color: FREE_GREEN }} />
            {freeNow} free
          </span>
        )}
        <span className="flex items-center gap-1 text-ink-200">
          <GamepadIcon className="size-3.5" style={{ color: XBOX_GREEN }} />
          Game Pass
        </span>
        <ChevronDownIcon className={`ml-auto size-4 text-gold-300 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div id={contentId} className="mt-2">
          <div role="tablist" aria-label="Side quests" className="mb-2 flex gap-1 border-b border-ink-800">
            {(
              [
                ['freeLoot', 'Free loot'],
                ['gamePass', 'Game Pass'],
                ...(wishlistGames.length > 0 ? [['forYou', "Scout's picks"] as const] : []),
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={extra === value}
                onClick={() => setExtra(value)}
                className={`-mb-px border-b-2 px-2.5 py-1.5 text-sm ${extra === value ? 'border-gold-300 text-ink-100' : 'border-transparent text-ink-400 hover:text-ink-200'}`}
              >
                {label}
              </button>
            ))}
          </div>
          {extra === 'freeLoot' && <FreeLootList wishlistIds={wishlistIds} />}
          {extra === 'gamePass' && <GamePassList />}
          {extra === 'forYou' && <SuggestionsList games={wishlistGames} wishlistIds={wishlistIds} />}
        </div>
      )}
    </div>
  )
}
