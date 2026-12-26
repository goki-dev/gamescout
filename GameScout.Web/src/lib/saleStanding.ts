import { formatDate } from './format.ts'

const MONTH = 30.44 * 86_400_000

interface Standing {
  discountPercent: number
  biggerDiscountEndedAt: string | null
}

/**
 * How the current sale compares with past ones: "Best ever", "Best in 14 months", or when a bigger discount
 * ended if that was under a month ago. Null when the game isn't on sale.
 */
export function saleStanding({ discountPercent, biggerDiscountEndedAt }: Standing, now = Date.now()): string | null {
  if (discountPercent <= 0) return null
  if (!biggerDiscountEndedAt) return 'Best ever'
  const months = Math.floor((now - Date.parse(biggerDiscountEndedAt)) / MONTH)
  if (months < 1) return `Beaten ${formatDate(biggerDiscountEndedAt)}`
  if (months >= 24) return `Best in ${Math.floor(months / 12)} years`
  return `Best in ${months} ${months === 1 ? 'month' : 'months'}`
}
