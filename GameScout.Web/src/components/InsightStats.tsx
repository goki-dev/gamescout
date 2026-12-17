import type { PriceInsights, PriceLow } from '../api/types'
import { formatDate, formatMoney } from '../lib/format'
import { SkeletonBar } from './Skeletons'

interface StatProps {
  label: string
  low: PriceLow | null
  currency: string | null
  featured: boolean
  isLoading: boolean
}

function Stat({ label, low, currency, featured, isLoading }: StatProps) {
  const price = low && currency ? formatMoney(low.priceCents, currency) : '—'
  return (
    <div className={featured ? 'flex items-baseline justify-between gap-3 border-b border-ink-700 pb-1.5' : 'min-w-0'}>
      <dt className={featured ? 'text-sm text-ink-400' : 'text-xs text-ink-500'}>{label}</dt>
      <dd className="flex items-baseline gap-2" title={low ? formatDate(low.seenAt) : undefined}>
        {featured && low && <span className="text-xs text-ink-500">{formatDate(low.seenAt)}</span>}
        {isLoading ? (
          <SkeletonBar className="my-0.5 h-4 w-16" />
        ) : (
          <span className={`font-semibold tabular-nums text-ink-100 ${featured ? '' : 'text-sm'}`}>{price}</span>
        )}
      </dd>
    </div>
  )
}

interface InsightStatsProps {
  insights: PriceInsights
  featured: boolean
  isLoading: boolean
}

/** The three lows: one line in normal cards, a dated list in the featured one. */
export function InsightStats({ insights, featured, isLoading }: InsightStatsProps) {
  const { currency } = insights
  const shared = { currency, featured, isLoading }
  return (
    <dl className={featured ? 'flex flex-col gap-2' : 'grid grid-cols-3 gap-2'}>
      <Stat label="All-time low" low={insights.allTimeLow} {...shared} />
      <Stat label="12-month low" low={insights.low12Months} {...shared} />
      <Stat label="6-month low" low={insights.low6Months} {...shared} />
    </dl>
  )
}
