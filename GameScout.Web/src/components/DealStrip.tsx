import type { PastSale, PriceInsights, PriceLow, StoreGame } from '../api/types'
import { formatDate, formatMoney } from '../lib/format'
import { PriceHistoryButton } from './PriceHistory'
import { SkeletonBar } from './Skeletons'

interface CellProps {
  label: string
  value: string
  detail: string | null
  isLoading: boolean
}

function Cell({ label, value, detail, isLoading }: CellProps) {
  return (
    <div className="min-w-0 flex-1 px-3 py-2">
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
  game: Pick<StoreGame, 'name' | 'itadId'>
  insights: Pick<PriceInsights, 'allTimeLow' | 'lastSale' | 'currency' | 'hasLimitedHistory'>
  isLoading: boolean
}

/** The all-time low and the last sale side by side, with the price history button at the end. */
export function DealStrip({ game, insights, isLoading }: DealStripProps) {
  const { allTimeLow, lastSale, currency, hasLimitedHistory } = insights
  return (
    <dl className="flex items-stretch divide-x divide-ink-700 rounded-lg border border-ink-700">
      <Cell label="All-time low" {...lowCell(allTimeLow, currency)} isLoading={isLoading} />
      <Cell label="Last sale" {...lastSaleCell(lastSale, currency, !hasLimitedHistory)} isLoading={isLoading} />
      {!isLoading && (
        <div className="grid place-items-center px-1.5">
          <PriceHistoryButton game={game} allTimeLow={allTimeLow} />
        </div>
      )}
    </dl>
  )
}
