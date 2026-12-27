import type { PriceInsights, PricePoint } from '../api/types'
import { bestDealSince, biggerDiscountEndedAt, findLastSale, monthsBefore } from './dealHistory.ts'
import { recommend } from './verdictRules.ts'

const DAY = 86_400_000

/** With less tracked history than this, GameScout won't make a buy/wait call. */
const MINIMUM_HISTORY = 30 * DAY

interface CurrentPrice {
  isFree: boolean
  price: { currency: string; finalCents: number; discountPercent: number } | null
}

/** Turns a price history into lows and a verdict: the history math is in dealHistory.ts, the verdicts in verdictRules.ts. */
export function calculateInsights({ isFree, price }: CurrentPrice, history: PricePoint[], now = new Date()): PriceInsights {
  // Prices in another currency can't be compared.
  const tracked = history
    .filter((p) => !price || p.currency === price.currency)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  // A past giveaway would make every low 0, so no later sale could ever be a record. A giveaway running now is
  // the current price, added below, so it still counts.
  const points = tracked.filter((p) => p.priceCents > 0)
  if (price) {
    points.push({
      at: now.toISOString(),
      priceCents: price.finalCents,
      currency: price.currency,
      discountPercent: price.discountPercent,
    })
  }

  // Deals are compared by discount, not price: regional prices drift with exchange rates, so the same sale can
  // show up at a different price.
  const allTimeLow = bestDealSince(points)
  const low12Months = bestDealSince(points, monthsBefore(now, 12))
  // Giveaways still count as tracked history.
  const historyStartsAt = (tracked[0] ?? points[0])?.at ?? null
  const hasLimitedHistory = historyStartsAt === null || now.getTime() - Date.parse(historyStartsAt) < MINIMUM_HISTORY

  return {
    currency: price?.currency ?? points[0]?.currency ?? null,
    allTimeLow,
    low12Months,
    biggerDiscountEndedAt: price && price.discountPercent > 0 ? biggerDiscountEndedAt(points) : null,
    lastSale: findLastSale(points),
    historyStartsAt,
    hasLimitedHistory,
    recommendation: recommend({ isFree, price, allTimeLow, low12Months, points, hasLimitedHistory }),
  }
}
