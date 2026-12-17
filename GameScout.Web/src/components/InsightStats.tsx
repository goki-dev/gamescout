import type { PriceInsights, PriceLow } from '../api/types'
import { formatDate, formatMoney } from '../lib/format'

interface StatProps {
  label: string
  low: PriceLow | null
  currency: string | null
  featured: boolean
}

function Stat({ label, low, currency, featured }: StatProps) {
  const price = low && currency ? formatMoney(low.priceCents, currency) : '—'
  return (
    <div className={featured ? 'flex items-baseline justify-between gap-3 border-b border-ink-700 pb-1.5' : 'min-w-0'}>
      <dt className={featured ? 'text-sm text-ink-400' : 'text-xs text-ink-500'}>{label}</dt>
      <dd className="flex items-baseline gap-2" title={low ? formatDate(low.seenAt) : undefined}>
        {featured && low && <span className="text-xs text-ink-500">{formatDate(low.seenAt)}</span>}
        <span className={`font-semibold tabular-nums text-ink-100 ${featured ? '' : 'text-sm'}`}>{price}</span>
      </dd>
    </div>
  )
}

/** The three lows: one line in normal cards, a dated list in the featured one. */
export function InsightStats({ insights, featured = false }: { insights: PriceInsights; featured?: boolean }) {
  const { currency } = insights
  return (
    <dl className={featured ? 'flex flex-col gap-2' : 'grid grid-cols-3 gap-2'}>
      <Stat label="All-time low" low={insights.allTimeLow} currency={currency} featured={featured} />
      <Stat label="12-month low" low={insights.low12Months} currency={currency} featured={featured} />
      <Stat label="6-month low" low={insights.low6Months} currency={currency} featured={featured} />
    </dl>
  )
}
