import type { Verdict } from '../api/types'
import { isGoodDeal, rarityStyle, VERDICTS } from '../lib/verdicts'
import { Tooltip } from './Tooltip'

function fillClass(verdict: Verdict) {
  return `${isGoodDeal(verdict) ? 'verdict-bright' : 'verdict-quiet'} ${verdict === 'Checking' ? 'animate-pulse' : ''}`
}

/** Full-width banner for cards, where the reason is printed below it. */
export function VerdictBanner({ verdict, large = false }: { verdict: Verdict; large?: boolean }) {
  const { label, Icon } = VERDICTS[verdict]
  return (
    <p
      style={rarityStyle(verdict)}
      className={`flex items-center font-display font-extrabold ${fillClass(verdict)} ${
        large ? 'gap-3 px-5 py-3 text-2xl' : 'gap-2 px-4 py-2 text-lg'
      }`}
    >
      {Icon && <Icon className={large ? 'size-7' : 'size-5'} />}
      {label}
    </p>
  )
}

/** Small filled label for the compact view. The reason shows in a tooltip. */
export function VerdictBadge({ verdict, reason, note }: { verdict: Verdict; reason: string; note: string | null }) {
  const { label, tooltip, Icon } = VERDICTS[verdict]
  return (
    <Tooltip
      content={
        <>
          <span className="font-semibold">{tooltip}</span>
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
