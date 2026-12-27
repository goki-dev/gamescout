const MONTH = 30.44 * 86_400_000

interface Standing {
  discountPercent: number
  biggerDiscountEndedAt: string | null
}

/**
 * "Best in 14 months" when the current discount beats every sale for at least a month. Null when the game isn't on
 * sale, when it's the biggest discount ever (the verdict already says so), or when a bigger one ended within a month.
 */
export function saleStanding({ discountPercent, biggerDiscountEndedAt }: Standing, now = Date.now()): string | null {
  if (discountPercent <= 0 || !biggerDiscountEndedAt) return null
  const months = Math.floor((now - Date.parse(biggerDiscountEndedAt)) / MONTH)
  if (months < 1) return null
  if (months >= 24) return `Best in ${Math.floor(months / 12)} years`
  return `Best in ${months} ${months === 1 ? 'month' : 'months'}`
}

/** saleStanding for a game with its verdict loaded. */
export function gameStanding(game: { price: { discountPercent: number } | null; insights: Pick<Standing, 'biggerDiscountEndedAt'> }, now = Date.now()) {
  return saleStanding({ discountPercent: game.price?.discountPercent ?? 0, biggerDiscountEndedAt: game.insights.biggerDiscountEndedAt }, now)
}
