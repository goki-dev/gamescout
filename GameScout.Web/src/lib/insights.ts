import type { PastSale, PriceInsights, PriceLow, PricePoint, Recommendation } from '../api/types'

const DAY = 86_400_000

/** With less tracked history than this, GameScout won't make a buy/wait call. */
const MINIMUM_HISTORY = 30 * DAY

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
    asDeepEndedAt: price && price.discountPercent > 0 ? asDeepEndedAt(points) : null,
    lastSale: findLastSale(points),
    historyStartsAt,
    hasLimitedHistory,
    recommendation: recommend({ isFree, price }, allTimeLow, low12Months, points, hasLimitedHistory),
  }
}

/**
 * Biggest discount in effect at any time since `since`, with the price it sold for then. A point recorded before
 * the window still counts, because that discount stayed in effect until the next point. Ties go to the most recent
 * sighting.
 */
export function bestDealSince(sortedPoints: PricePoint[], since?: Date): PriceLow | null {
  let best: PriceLow | null = null
  let carriedIn: PricePoint | null = null
  let runStart = 0
  let previousDiscount: number | null = null
  const start = since?.getTime() ?? -Infinity

  const consider = ({ priceCents, discountPercent }: PricePoint, seen: number) => {
    if (
      !best ||
      discountPercent > best.discountPercent ||
      (discountPercent === best.discountPercent && seen > Date.parse(best.seenAt))
    ) {
      best = { priceCents, discountPercent, seenAt: new Date(seen).toISOString() }
    }
  }

  for (const point of sortedPoints) {
    const at = Date.parse(point.at)
    // Consecutive points at the same discount are one stretch, so report when that stretch began.
    if (point.discountPercent !== previousDiscount) {
      runStart = at
      previousDiscount = point.discountPercent
    }
    if (at < start) {
      carriedIn = point
      continue
    }
    consider(point, Math.max(runStart, start))
  }
  if (carriedIn) consider(carriedIn, start)
  return best
}

/**
 * When a bigger discount than the current one was last in effect: the time the next price change replaced it.
 * Null when the current discount is the biggest ever.
 */
export function biggerDiscountEndedAt(sortedPoints: PricePoint[]): string | null {
  const current = sortedPoints.at(-1)
  if (!current) return null
  const last = sortedPoints.findLastIndex((p) => p.discountPercent > current.discountPercent)
  return last === -1 ? null : sortedPoints[last + 1].at
}

/**
 * When the game was last at least this discounted before the current sale: the time the next price change ended
 * that earlier sale. Null when the current discount has never been reached before.
 */
export function asDeepEndedAt(sortedPoints: PricePoint[]): string | null {
  const current = sortedPoints.at(-1)
  if (!current) return null
  // The current sale started after the last point at a different discount.
  const saleStart = sortedPoints.findLastIndex((p) => p.discountPercent !== current.discountPercent) + 1
  const last = sortedPoints.slice(0, saleStart).findLastIndex((p) => p.discountPercent >= current.discountPercent)
  return last === -1 ? null : sortedPoints[last + 1].at
}

/** The latest sale that has ended, at its biggest discount. Changes without a full-price gap count as one sale. */
export function findLastSale(sortedPoints: PricePoint[]): PastSale | null {
  // A sale ends where a full-price point follows a discounted one.
  const end = sortedPoints.findLastIndex((p, i) => p.discountPercent <= 0 && sortedPoints[i - 1]?.discountPercent > 0)
  if (end === -1) return null

  const start = sortedPoints.slice(0, end).findLastIndex((p) => p.discountPercent <= 0) + 1
  const best = sortedPoints.slice(start, end).reduce((a, b) => (b.discountPercent > a.discountPercent ? b : a))
  return { endedAt: sortedPoints[end].at, priceCents: best.priceCents, discountPercent: best.discountPercent }
}

/** Biggest discount before the current one took effect, so a new record still counts as one until its sale ends. */
function bestBeforeNow(sortedPoints: PricePoint[]): number | null {
  const current = sortedPoints.at(-1)?.discountPercent
  const lastOther = sortedPoints.findLastIndex((p) => p.discountPercent !== current)
  return lastOther === -1 ? null : Math.max(...sortedPoints.slice(0, lastOther + 1).map((p) => p.discountPercent))
}

/** When the discount reached `discountPercent` before the current time it did, latest first. */
function earlierDatesAt(discountPercent: number, sortedPoints: PricePoint[]): string[] {
  return sortedPoints
    .filter((p, i) => p.discountPercent === discountPercent && sortedPoints[i - 1]?.discountPercent !== discountPercent)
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

  const { discountPercent: discount } = price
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
  if (discount <= 0) {
    if (allTime.discountPercent <= 0) {
      return { verdict: 'NeverDiscounted', reason: "Full price, and it's never been on sale. No sale to wait for yet." }
    }
    const recent = low12.discountPercent > 0 ? low12 : allTime
    return { verdict: 'Wait', reason: `Full price. It was ${recent.discountPercent}% off in ${month(recent.seenAt)}.` }
  }
  if (discount >= allTime.discountPercent) {
    const previousBest = bestBeforeNow(points)
    if (previousBest === null || discount <= previousBest) {
      const months = [...new Set(earlierDatesAt(discount, points).map(month))]
      const also = months.length > 0 ? ` Also this deep in ${months.slice(0, 2).join(' and ')}.` : ''
      return { verdict: 'EpicDeal', reason: `${discount}% off, matching its biggest discount ever.${also}` }
    }
    // On a first sale, the previous best is no discount at all, which says nothing.
    const previous = previousBest > 0 ? ` Previous best: ${previousBest}% off.` : ''
    return {
      // Any new record discount is Legendary, however big. Ties with an earlier one stay Epic.
      verdict: 'BuyNow',
      reason: `${discount}% off, its biggest discount ever.${previous}`,
    }
  }
  if (discount >= low12.discountPercent) {
    return {
      verdict: 'GoodDeal',
      reason: `Biggest discount in 12 months. Only the ${allTime.discountPercent}% off in ${month(allTime.seenAt)} beat it.`,
    }
  }
  return {
    verdict: 'Wait',
    reason: `It was ${low12.discountPercent}% off in ${month(low12.seenAt)}. This sale can be beaten.`,
  }
}
