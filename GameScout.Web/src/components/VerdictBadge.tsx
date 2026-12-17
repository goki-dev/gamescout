import type { Verdict } from '../api/types'
import { isGoodDeal, rarityStyle, VERDICTS } from '../lib/verdicts'
import { Tooltip } from './Tooltip'

function fillClass(verdict: Verdict) {
  return `${isGoodDeal(verdict) ? 'verdict-bright' : 'verdict-quiet'} ${verdict === 'Checking' ? 'animate-pulse' : ''}`
}

/** Full-width banner for cards: the verdict and what it means. The game's own reason is printed below it. */
export function VerdictBanner({ verdict, large = false }: { verdict: Verdict; large?: boolean }) {
  const { label, description, Icon } = VERDICTS[verdict]
  return (
    <div
      style={rarityStyle(verdict)}
      className={`flex items-center ${fillClass(verdict)} ${
        large ? 'gap-3 px-5 py-3' : 'gap-2.5 px-4 py-2'
      }`}
    >
      {Icon && <Icon className={`shrink-0 ${large ? 'size-8' : 'size-6'}`} />}
      <div className="min-w-0">
        <p className={`font-display font-extrabold leading-tight ${large ? 'text-2xl' : 'text-lg'}`}>{label}</p>
        <p className={`font-medium leading-snug ${large ? 'text-sm' : 'text-xs'}`}>{description}</p>
      </div>
    </div>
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
        className={`inline-flex cursor-help items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 font-display text-xs font-bold ${fillClass(verdict)}`}
      >
        {Icon && <Icon className="size-3.5" />}
        {label}
      </span>
    </Tooltip>
  )
}
