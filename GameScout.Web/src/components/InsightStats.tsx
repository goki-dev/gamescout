import type { PriceInsights } from '../api/types'
import { formatDate, formatMoney } from '../lib/format'
import { saleStanding } from '../lib/saleStanding'
import { SkeletonBar } from './Skeletons'

interface StatProps {
  label: string
  value: string
  detail: string | null
  featured: boolean
  isLoading: boolean
}

function Stat({ label, value, detail, featured, isLoading }: StatProps) {
  return (
    <div className={featured ? 'flex items-baseline justify-between gap-3 border-b border-ink-700 pb-1.5' : 'min-w-0'}>
      <dt className={featured ? 'text-sm text-ink-400' : 'text-xs text-ink-500'}>{label}</dt>
      <dd className={featured ? 'flex items-baseline gap-2' : 'flex flex-col'}>
        {isLoading ? (
          <SkeletonBar className="my-0.5 h-4 w-16" />
        ) : (
          <>
            <span className={`font-semibold tabular-nums text-ink-100 ${featured ? '' : 'text-sm'}`}>{value}</span>
            {detail && <span className="text-xs tabular-nums text-ink-500">{detail}</span>}
          </>
        )}
      </dd>
    </div>
  )
}

interface InsightStatsProps {
  insights: Pick<PriceInsights, 'allTimeLow' | 'currency' | 'biggerDiscountEndedAt'>
  discountPercent: number
  featured: boolean
  isLoading: boolean
}

/** The biggest discount ever, with its price and date, and how the current sale compares. */
export function InsightStats({ insights, discountPercent, featured, isLoading }: InsightStatsProps) {
  const { allTimeLow: best, currency } = insights
  const standing = saleStanding({ discountPercent, biggerDiscountEndedAt: insights.biggerDiscountEndedAt })
  const shared = { featured, isLoading }
  const detail = best && [currency && formatMoney(best.priceCents, currency), formatDate(best.seenAt)].filter(Boolean).join(', ')
  return (
    <dl className={featured ? 'flex flex-col gap-2' : 'grid grid-cols-2 gap-2'}>
      <Stat label="Best ever" value={best ? `-${best.discountPercent}%` : '—'} detail={detail || null} {...shared} />
      {standing && <Stat label="This sale" value={standing} detail={null} {...shared} />}
    </dl>
  )
}
