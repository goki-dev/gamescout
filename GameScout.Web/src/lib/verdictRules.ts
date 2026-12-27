import type { PriceLow, PricePoint, Recommendation } from '../api/types'
import { bestBeforeNow, earlierDatesAt } from './dealHistory.ts'

// Which verdict a game gets, and the reason shown under it. Wording matches the gamer-style badges (Legendary drop,
// Epic drop, Save your gold, ...). How each verdict looks is in VERDICTS, in verdicts.ts.

/** Everything the rules look at. Points are sorted oldest first and end with today's price. */
export interface VerdictFacts {
  isFree: boolean
  price: { discountPercent: number } | null
  allTimeLow: PriceLow | null
  low12Months: PriceLow | null
  points: PricePoint[]
  hasLimitedHistory: boolean
}

/** The facts of a game with a price and lows, which every rule below can count on. */
export interface PricedFacts {
  discount: number
  allTime: PriceLow
  low12: PriceLow
  points: PricePoint[]
  hasLimitedHistory: boolean
}

/** A verdict when it applies to the game, otherwise null to let the next rule decide. */
export type VerdictRule = (facts: PricedFacts) => Recommendation | null

const date = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString('en-US', { timeZone: 'UTC', ...options })
const month = (iso: string) => date(iso, { month: 'short', year: 'numeric' })

const scouting: VerdictRule = ({ hasLimitedHistory, discount, points }) => {
  if (!hasLimitedHistory) return null
  const since = points[0] ? date(points[0].at, { month: 'short', day: 'numeric' }) : 'today'
  return {
    verdict: 'NotEnoughData',
    reason:
      discount > 0
        ? `${discount}% off, but its price history only starts ${since}. Too early to call.`
        : `Price history only starts ${since}. Check back in a few weeks.`,
  }
}

const neverDiscounted: VerdictRule = ({ discount, allTime }) =>
  discount <= 0 && allTime.discountPercent <= 0
    ? { verdict: 'NeverDiscounted', reason: "Full price, and it's never been on sale. No sale to wait for yet." }
    : null

const fullPrice: VerdictRule = ({ discount, allTime, low12 }) => {
  if (discount > 0) return null
  const recent = low12.discountPercent > 0 ? low12 : allTime
  return { verdict: 'Wait', reason: `Full price. It was ${recent.discountPercent}% off in ${month(recent.seenAt)}.` }
}

/** Any new record discount is Legendary, however big. Ties with an earlier one stay Epic. */
const newRecord: VerdictRule = ({ discount, allTime, points }) => {
  if (discount < allTime.discountPercent) return null
  // Before the current discount took effect, so a new record still counts as one until its sale ends.
  const previousBest = bestBeforeNow(points)
  if (previousBest === null || discount <= previousBest) return null
  // On a first sale, the previous best is no discount at all, which says nothing.
  const previous = previousBest > 0 ? ` Previous best: ${previousBest}% off.` : ''
  return { verdict: 'BuyNow', reason: `${discount}% off, its biggest discount ever.${previous}` }
}

const tiesRecord: VerdictRule = ({ discount, allTime, points }) => {
  if (discount < allTime.discountPercent) return null
  const months = [...new Set(earlierDatesAt(discount, points).map(month))]
  const also = months.length > 0 ? ` Also this deep in ${months.slice(0, 2).join(' and ')}.` : ''
  return { verdict: 'EpicDeal', reason: `${discount}% off, matching its record discount.${also}` }
}

const bestIn12Months: VerdictRule = ({ discount, allTime, low12 }) =>
  discount >= low12.discountPercent
    ? { verdict: 'GoodDeal', reason: `Biggest discount in 12 months. Only the ${allTime.discountPercent}% off in ${month(allTime.seenAt)} beat it.` }
    : null

/** When no rule applies: a bigger sale ran within a year. */
const canBeBeaten = ({ low12 }: PricedFacts): Recommendation => ({
  verdict: 'Wait',
  reason: `It was ${low12.discountPercent}% off in ${month(low12.seenAt)}. This sale can be beaten.`,
})

/** Checked in order; the first that applies decides. Add a verdict by adding a rule here. */
export const VERDICT_RULES: VerdictRule[] = [scouting, neverDiscounted, fullPrice, newRecord, tiesRecord, bestIn12Months]

/** The verdict and its reason for a game. */
export function recommend({ isFree, price, allTimeLow, low12Months, points, hasLimitedHistory }: VerdictFacts): Recommendation {
  if (isFree) return { verdict: 'Free', reason: 'Free to play. Nothing to wait for.' }
  if (!price || !allTimeLow || !low12Months) return { verdict: 'Unavailable', reason: 'No current Steam price found for this one.' }
  const facts: PricedFacts = { discount: price.discountPercent, allTime: allTimeLow, low12: low12Months, points, hasLimitedHistory }
  for (const rule of VERDICT_RULES) {
    const recommendation = rule(facts)
    if (recommendation) return recommendation
  }
  return canBeBeaten(facts)
}
