import { gamePassMatch, type GamePassStatus } from '../lib/gamePass'
import { useGamePass } from '../hooks/useGamePass'
import { XBOX_GREEN } from '../lib/colors'
import { GamepadIcon } from './icons'

const LABELS: Record<GamePassStatus, string> = { on: 'On Game Pass', coming: 'Coming to Game Pass', leaving: 'Leaving Game Pass' }
const TITLES: Record<GamePassStatus, string> = {
  on: 'Included with PC Game Pass, so subscribers can play it without buying.',
  coming: 'Coming to Game Pass soon: worth waiting if you subscribe.',
  leaving: 'Leaving Game Pass soon.',
}

/** Links a wishlist game to Xbox when Game Pass has it. `iconOnly` for compact rows. */
export function GamePassTag({ name, iconOnly = false, className = '' }: { name: string; iconOnly?: boolean; className?: string }) {
  const { data } = useGamePass()
  const match = data ? gamePassMatch(data, name) : null
  if (!match) return null
  const title = `${TITLES[match.status]} Matched by name, from Xbox's ${data?.market} store.`
  return (
    <a
      href={match.url}
      target="_blank"
      rel="noreferrer"
      title={title}
      aria-label={iconOnly ? LABELS[match.status] : undefined}
      style={{ color: XBOX_GREEN, backgroundColor: `color-mix(in srgb, ${XBOX_GREEN} 14%, transparent)` }}
      className={`inline-flex w-fit shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold leading-tight hover:brightness-125 ${className}`}
    >
      <GamepadIcon className="size-3.5" />
      {!iconOnly && LABELS[match.status]}
    </a>
  )
}
