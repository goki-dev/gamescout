import { formatCountdown } from '../lib/format'
import { Tooltip } from './Tooltip'

interface SaleEndsProps {
  endsAt: string | null
  /** "Sale ends Dec 17" in cards; just "ends Dec 17" where space is tight. */
  short?: boolean
}

/** Muted line saying when a sale ends; turns amber in the last 3 days. Exact time on hover. */
export function SaleEnds({ endsAt, short = false }: SaleEndsProps) {
  const countdown = endsAt ? formatCountdown(endsAt) : null
  if (!countdown) return null

  return (
    <Tooltip content={<>Sale ends {countdown.exact}</>}>
      <span className={`text-[11px] leading-tight ${countdown.urgent ? 'font-medium text-amber-300' : 'text-slate-500'}`}>
        {short ? 'ends' : 'Sale ends'} {countdown.text}
      </span>
    </Tooltip>
  )
}
