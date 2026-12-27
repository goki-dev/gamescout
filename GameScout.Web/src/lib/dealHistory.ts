import type { PastSale, PriceLow, PricePoint } from '../api/types'

// What a game's price history says about its sales. Every function takes the points sorted oldest first.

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
export function bestBeforeNow(sortedPoints: PricePoint[]): number | null {
  const current = sortedPoints.at(-1)?.discountPercent
  const lastOther = sortedPoints.findLastIndex((p) => p.discountPercent !== current)
  return lastOther === -1 ? null : Math.max(...sortedPoints.slice(0, lastOther + 1).map((p) => p.discountPercent))
}

/** When the discount reached `discountPercent` before the current time it did, latest first. */
export function earlierDatesAt(discountPercent: number, sortedPoints: PricePoint[]): string[] {
  return sortedPoints
    .filter((p, i) => p.discountPercent === discountPercent && sortedPoints[i - 1]?.discountPercent !== discountPercent)
    .map((p) => p.at)
    .reverse()
    .slice(1)
}

/** Same day N months earlier, or that month's last day when it's shorter. */
export function monthsBefore(date: Date, months: number): Date {
  const result = new Date(date)
  result.setUTCMonth(result.getUTCMonth() - months)
  if (result.getUTCDate() !== date.getUTCDate()) result.setUTCDate(0)
  return result
}
