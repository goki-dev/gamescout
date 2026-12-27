import type { PastSale, PriceInsights, PriceLow, StoreGame } from '../api/types'
import type { ReactNode } from 'react'
import { formatDate, formatMoney } from '../lib/format'
import { PriceHistoryButton } from './PriceHistory'
import { SkeletonBar } from './Skeletons'

interface CellProps {
  label: string
  value: string
  detail: string | null
  isLoading: boolean
  /** Sits in the cell's top-right corner. */
  action?: ReactNode
}

function Cell({ label, value, detail, isLoading, action }: CellProps) {
  return (
    <div className="relative min-w-0 flex-1 px-3 py-2">
      {action && <div className="absolute right-1 top-1">{action}</div>}
      <dt className="text-xs text-ink-500">{label}</dt>
      <dd className="flex flex-col tabular-nums">
        {isLoading ? (
          <SkeletonBar className="my-1 h-4 w-14" />
        ) : (
          <>
            <span className="font-semibold text-ink-100">{value}</span>
            {detail && <span className="text-xs text-ink-500">{detail}</span>}
          </>
        )}
      </dd>
    </div>
  )
}

function lowCell(low: PriceLow | null, currency: string | null) {
  if (!low) return { value: '—', detail: null }
  const price = currency ? `${formatMoney(low.priceCents, currency)}, ` : ''
  return { value: `-${low.discountPercent}%`, detail: `${price}${formatDate(low.seenAt)}` }
}

function lastSaleCell(sale: PastSale | null, currency: string | null, hasHistory: boolean) {
  if (sale) {
    const price = currency ? `${formatMoney(sale.priceCents, currency)}, ` : ''
    return { value: `-${sale.discountPercent}%`, detail: `${price}ended ${formatDate(sale.endedAt)}` }
  }
  return { value: hasHistory ? 'None yet' : '—', detail: null }
}

interface DealStripProps {
  game: Pick<StoreGame, 'name' | 'itadId' | 'price' | 'storeDeals' | 'storeUrl'>
  insights: Pick<PriceInsights, 'allTimeLow' | 'lastSale' | 'currency' | 'hasLimitedHistory'>
  isLoading: boolean
}

/** The biggest discount ever and the last sale side by side, with the price history button in the corner. */
export function DealStrip({ game, insights, isLoading }: DealStripProps) {
  const { allTimeLow, lastSale, currency, hasLimitedHistory } = insights
  return (
    <dl className="flex items-stretch divide-x divide-ink-700 rounded-lg border border-ink-700">
      <Cell label="Best ever" {...lowCell(allTimeLow, currency)} isLoading={isLoading} />
      <Cell
        label="Last sale"
        {...lastSaleCell(lastSale, currency, !hasLimitedHistory)}
        isLoading={isLoading}
        action={!isLoading && <PriceHistoryButton game={game} allTimeLow={allTimeLow} />}
      />
    </dl>
  )
}
