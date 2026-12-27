import type { PriceInsights } from '../api/types'
import { formatDate } from './format.ts'

const MONTH = 30.44 * 86_400_000

type Standing = Pick<PriceInsights, 'biggerDiscountEndedAt' | 'asDeepEndedAt'> & { discountPercent: number }

/** "2 months", "1 month", "3 years", or null under a month. */
function monthsSince(iso: string, now: number): string | null {
  const months = Math.floor((now - Date.parse(iso)) / MONTH)
  if (!(months >= 1)) return null
  if (months >= 24) return `${Math.floor(months / 12)} years`
  return `${months} ${months === 1 ? 'month' : 'months'}`
}

/**
 * How the current sale compares with past ones, or null when the game isn't on sale.
 * - A bigger discount ran before: "Best in 14 months", counted from when it ended. Hidden if that was under a month ago.
 * - It ties its biggest discount ever: "Last this deep 3 months ago", or the date when that was under a month ago.
 * - A new record: null, since the verdict already says so.
 */
export function saleStanding({ discountPercent, biggerDiscountEndedAt, asDeepEndedAt }: Standing, now = Date.now()): string | null {
  if (discountPercent <= 0) return null
  if (biggerDiscountEndedAt) {
    const since = monthsSince(biggerDiscountEndedAt, now)
    return since && `Best in ${since}`
  }
  if (asDeepEndedAt) {
    const since = monthsSince(asDeepEndedAt, now)
    return since ? `Last this deep ${since} ago` : `Last this deep ${formatDate(asDeepEndedAt)}`
  }
  return null
}
