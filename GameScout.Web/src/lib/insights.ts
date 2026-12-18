import type { PastSale, PriceInsights, PriceLow, PricePoint, Recommendation } from '../api/types'
import { formatMoney } from './format.ts'

const DAY = 86_400_000

/** With less tracked history than this, GameScout won't make a buy/wait call. */
const MINIMUM_HISTORY = 30 * DAY

/** A record low needs at least this discount to be a Legendary drop. */
export const LEGENDARY_DISCOUNT = 50

interface CurrentPrice {
  isFree: boolean
  price: { currency: string; finalCents: number; discountPercent: number } | null
}

/** Turns a price history into lows and a buy recommendation. */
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

  const allTimeLow = lowestSince(points)
  const low12Months = lowestSince(points, monthsBefore(now, 12))
  const low6Months = lowestSince(points, monthsBefore(now, 6))
  // Giveaways still count as tracked history.
  const historyStartsAt = (tracked[0] ?? points[0])?.at ?? null
  const hasLimitedHistory = historyStartsAt === null || now.getTime() - Date.parse(historyStartsAt) < MINIMUM_HISTORY

  return {
    currency: price?.currency ?? points[0]?.currency ?? null,
    allTimeLow,
    low12Months,
    low6Months,
    lastSale: findLastSale(points),
    historyStartsAt,
    hasLimitedHistory,
    recommendation: recommend({ isFree, price }, allTimeLow, low12Months, points, hasLimitedHistory),
  }
}

/**
 * Lowest price in effect at any time since `since`. A point recorded before the window still counts, because
 * that price stayed in effect until the next point. Ties go to the most recent sighting.
 */
export function lowestSince(sortedPoints: PricePoint[], since?: Date): PriceLow | null {
  let best: PriceLow | null = null
  let carriedIn: PricePoint | null = null
  let runStart = 0
  let previousPrice: number | null = null
  const start = since?.getTime() ?? -Infinity

  const consider = (priceCents: number, seen: number) => {
    if (!best || priceCents < best.priceCents || (priceCents === best.priceCents && seen > Date.parse(best.seenAt))) {
      best = { priceCents, seenAt: new Date(seen).toISOString() }
    }
  }

  for (const point of sortedPoints) {
    const at = Date.parse(point.at)
    // Consecutive points at the same price are one stretch, so report when that stretch began.
    if (point.priceCents !== previousPrice) {
      runStart = at
      previousPrice = point.priceCents
    }
    if (at < start) {
      carriedIn = point
      continue
    }
    consider(point.priceCents, Math.max(runStart, start))
  }
  if (carriedIn) consider(carriedIn.priceCents, start)
  return best
}

/** The latest sale that has ended. Price changes without a full-price gap between them count as one sale. */
export function findLastSale(sortedPoints: PricePoint[]): PastSale | null {
  // A sale ends where a full-price point follows a discounted one.
  const end = sortedPoints.findLastIndex((p, i) => p.discountPercent <= 0 && sortedPoints[i - 1]?.discountPercent > 0)
  if (end === -1) return null

  const start = sortedPoints.slice(0, end).findLastIndex((p) => p.discountPercent <= 0) + 1
  const best = sortedPoints.slice(start, end).reduce((a, b) => (b.priceCents < a.priceCents ? b : a))
  return { endedAt: sortedPoints[end].at, priceCents: best.priceCents, discountPercent: best.discountPercent }
}

/** Lowest price before the current one took effect, so a new record still counts as one until its sale ends. */
function lowBeforeNow(sortedPoints: PricePoint[]): number | null {
  const current = sortedPoints.at(-1)?.priceCents
  const lastOther = sortedPoints.findLastIndex((p) => p.priceCents !== current)
  return lastOther === -1 ? null : Math.min(...sortedPoints.slice(0, lastOther + 1).map((p) => p.priceCents))
}

/** When the price dropped to `priceCents` before the current time it did, latest first. */
function earlierDatesAt(priceCents: number, sortedPoints: PricePoint[]): string[] {
  return sortedPoints
    .filter((p, i) => p.priceCents === priceCents && sortedPoints[i - 1]?.priceCents !== priceCents)
    .map((p) => p.at)
    .reverse()
    .slice(1)
}

/** Same day N months earlier, or that month's last day when it's shorter. */
function monthsBefore(date: Date, months: number): Date {
  const result = new Date(date)
  result.setUTCMonth(result.getUTCMonth() - months)
  if (result.getUTCDate() !== date.getUTCDate()) result.setUTCDate(0)
  return result
}

function recommend(
  { isFree, price }: CurrentPrice,
  allTime: PriceLow | null,
  low12: PriceLow | null,
  points: PricePoint[],
  limited: boolean,
): Recommendation {
  // Wording matches the gamer-style badges (Legendary drop, Epic drop, Save your gold, ...).
  if (isFree) return { verdict: 'Free', reason: 'Free to play. Nothing to wait for.' }
  if (!price || !allTime || !low12) return { verdict: 'Unavailable', reason: 'No current Steam price found for this one.' }

  const { finalCents: current, discountPercent: discount, currency } = price
  const money = (cents: number) => formatMoney(cents, currency)
  const date = (iso: string, options: Intl.DateTimeFormatOptions) =>
    new Date(iso).toLocaleDateString('en-US', { timeZone: 'UTC', ...options })
  const month = (iso: string) => date(iso, { month: 'short', year: 'numeric' })

  if (limited) {
    const since = points[0] ? date(points[0].at, { month: 'short', day: 'numeric' }) : 'today'
    return {
      verdict: 'NotEnoughData',
      reason:
        discount > 0
          ? `${discount}% off, but its price history only starts ${since}. Too early to call.`
          : `Price history only starts ${since}. Check back in a few weeks.`,
    }
  }
  if (current <= allTime.priceCents) {
    // Without a discount, this is the regular price, so it has never sold for less. That's not a deal.
    if (discount <= 0) {
      return { verdict: 'NeverDiscounted', reason: "Full price, and it's never sold for less. No sale to wait for yet." }
    }
    const previousLow = lowBeforeNow(points)
    if (previousLow === null || current >= previousLow) {
      const months = [...new Set(earlierDatesAt(current, points).map(month))]
      const also = months.length > 0 ? ` Also this price in ${months.slice(0, 2).join(' and ')}.` : ''
      return { verdict: 'EpicDeal', reason: `${discount}% off, matching its record low.${also}` }
    }
    // On a first sale, the previous best is just the full price, which says nothing.
    const previous = findLastSale(points) ? ` Previous best: ${money(previousLow)}.` : ''
    return {
      verdict: discount >= LEGENDARY_DISCOUNT ? 'BuyNow' : 'EpicDeal',
      reason: `${discount}% off, a new record low.${previous}`,
    }
  }
  if (current <= low12.priceCents) {
    return {
      verdict: 'GoodDeal',
      reason: `Cheapest in 12 months. Only the ${money(allTime.priceCents)} drop in ${month(allTime.seenAt)} beat it.`,
    }
  }
  return {
    verdict: 'Wait',
    reason:
      discount > 0
        ? `It dropped to ${money(low12.priceCents)} in ${month(low12.seenAt)}. This sale can be beaten.`
        : `Full price. It dropped to ${money(low12.priceCents)} as recently as ${month(low12.seenAt)}.`,
  }
}
