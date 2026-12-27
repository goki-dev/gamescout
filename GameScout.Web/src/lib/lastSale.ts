import type { GameDetails } from '../api/types'
import { formatDate, formatMoney } from './format.ts'
import { isOnSale } from './sale.ts'

/** "Last sale ended Nov 28, 2026 at ₱1,196.00 (-60%)". Null when there isn't enough history to say. */
export function lastSaleText({ isFree, price, insights }: GameDetails): string | null {
  const { lastSale, currency, hasLimitedHistory, historyStartsAt } = insights
  const onSale = isOnSale({ price })

  if (lastSale && currency) {
    const { endedAt, priceCents, discountPercent } = lastSale
    const label = onSale ? 'Previous sale' : 'Last sale'
    return `${label} ended ${formatDate(endedAt)} at ${formatMoney(priceCents, currency)} (-${discountPercent}%)`
  }
  if (isFree || !price || !historyStartsAt || hasLimitedHistory) return null
  return onSale ? 'First sale ever' : 'Never been on sale'
}
