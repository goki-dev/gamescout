import type { Verdict } from '../api/types'
import { isGoodDeal, rarityStyle, VERDICTS } from '../lib/verdicts'
import { Tooltip } from './Tooltip'

function fillClass(verdict: Verdict) {
  return `${isGoodDeal(verdict) ? 'verdict-bright' : 'verdict-quiet'} ${verdict === 'Checking' ? 'animate-pulse' : ''}`
}

/** Full-width banner for cards. A tooltip explains the verdict; the game's own reason is printed below the banner. */
export function VerdictBanner({ verdict, large = false }: { verdict: Verdict; large?: boolean }) {
  const { label, description, Icon } = VERDICTS[verdict]
  return (
    <Tooltip content={description} className="block">
      <span
        style={rarityStyle(verdict)}
        className={`flex cursor-help items-center font-loot font-black leading-7 ${fillClass(verdict)} ${
          large ? 'gap-3 px-5 py-3 text-[1.6rem]' : 'gap-2 px-4 py-2 text-[1.2rem]'
        }`}
      >
        {Icon && <Icon className={large ? 'size-7' : 'size-5'} />}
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
        className={`inline-flex cursor-help items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 font-loot text-[0.8rem] font-black leading-4 ${fillClass(verdict)}`}
      >
        {Icon && <Icon className="size-3.5" />}
        {label}
      </span>
    </Tooltip>
  )
}
