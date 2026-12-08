import type { PriceInsights, PriceLow } from '../api/types'
import { formatDate, formatMoney } from '../lib/format'

function Stat({ label, low, currency }: { label: string; low: PriceLow | null; currency: string | null }) {
  return (
    <div className="min-w-0 rounded bg-slate-800/50 px-2 py-1">
      <dt className="text-[10px] uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="flex min-w-0 items-baseline gap-1.5">
        <span className="text-sm font-medium tabular-nums text-slate-200">
          {low && currency ? formatMoney(low.priceCents, currency) : '—'}
        </span>
        {low && <span className="truncate text-[11px] text-slate-500">{formatDate(low.seenAt)}</span>}
      </dd>
    </div>
  )
}

export function InsightStats({ insights }: { insights: PriceInsights }) {
  return (
    <dl className="grid grid-cols-3 gap-1.5">
      <Stat label="All-time low" low={insights.allTimeLow} currency={insights.currency} />
      <Stat label="12-month low" low={insights.low12Months} currency={insights.currency} />
      <Stat label="6-month low" low={insights.low6Months} currency={insights.currency} />
    </dl>
  )
}
