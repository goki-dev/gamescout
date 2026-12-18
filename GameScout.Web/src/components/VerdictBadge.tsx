import type { Verdict } from '../api/types'
import { isGoodDeal, rarityStyle, VERDICTS } from '../lib/verdicts'
import { Tooltip } from './Tooltip'

function labelClass(verdict: Verdict) {
  return `font-loot font-bold tracking-wider ${isGoodDeal(verdict) ? 'verdict-bright' : 'verdict-quiet'} ${verdict === 'Checking' ? 'animate-pulse' : ''}`
}

/** Full-width banner for cards. A tooltip explains the verdict; the game's own reason is printed below the banner. */
export function VerdictBanner({ verdict, large = false }: { verdict: Verdict; large?: boolean }) {
  const { label, description, Icon } = VERDICTS[verdict]
  return (
    <Tooltip content={description} className="block">
      <span
        style={rarityStyle(verdict)}
        className={`flex cursor-help items-center ${labelClass(verdict)} ${
          large ? 'gap-2.5 px-5 py-2.5 text-lg leading-6' : 'gap-2 px-4 py-1.5 text-[0.95rem] leading-5'
        }`}
      >
        {Icon && <Icon className={large ? 'size-5' : 'size-4'} />}
        {label}
      </span>
    </Tooltip>
  )
}

/** Small filled label for the compact view. The reason shows in a tooltip. */
export function VerdictBadge({ verdict, reason, note }: { verdict: Verdict; reason: string; note: string | null }) {
  const { label, description, Icon } = VERDICTS[verdict]
  return (
    <Tooltip
      content={
        <>
          <span className="font-semibold">{description}</span>
          <span className="mt-0.5 block text-ink-300">{reason}</span>
          {note && <span className="mt-1 block text-ink-400">{note}</span>}
        </>
      }
    >
      <span
        style={rarityStyle(verdict)}
        className={`inline-flex cursor-help items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs leading-4 ${labelClass(verdict)}`}
      >
        {Icon && <Icon className="size-3.5" />}
        {label}
      </span>
    </Tooltip>
  )
}
