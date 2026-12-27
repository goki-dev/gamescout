import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bestDealSince, findLastSale } from '../src/lib/dealHistory.ts'
import { calculateInsights } from '../src/lib/insights.ts'
import { saleStanding } from '../src/lib/saleStanding.ts'

const NOW = new Date('2026-12-08T12:00:00Z')
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString()
const at = (days: number, priceCents: number, currency = 'USD', discountPercent = 0) => ({
  at: daysAgo(days),
  priceCents,
  currency,
  discountPercent,
})
const sale = (days: number, priceCents: number, discountPercent: number) => at(days, priceCents, 'USD', discountPercent)
const calc = (current: number | null, discountPercent: number, ...history: ReturnType<typeof at>[]) =>
  calculateInsights(
    { isFree: false, price: current === null ? null : { currency: 'USD', finalCents: current, discountPercent } },
    history,
    NOW,
  )

test('a discount carried into the window counts', () => {
  const since = new Date('2025-12-08T12:00:00Z')
  assert.deepEqual(bestDealSince([sale(400, 500, 75), at(100, 2000)], since), {
    priceCents: 500,
    discountPercent: 75,
    seenAt: since.toISOString(),
  })
})

test('ties go to the most recent sighting', () => {
  assert.equal(bestDealSince([sale(300, 999, 50), at(200, 1999), sale(50, 999, 50)])?.seenAt, daysAgo(50))
})

test('best deals for the record and the last 12 months are separate', () => {
  const r = calc(2000, 0, sale(700, 300, 85), at(690, 2000), sale(300, 800, 60), at(290, 2000), sale(60, 1200, 40), at(50, 2000))
  assert.equal(r.allTimeLow?.discountPercent, 85)
  assert.equal(r.low12Months?.discountPercent, 60)
  assert.equal(r.hasLimitedHistory, false)
})

test('deals are compared by discount, not price, so exchange rates do not matter', () => {
  // The same 50% sale costs more now because the regional price went up.
  const past = [at(400, 2000), sale(200, 1000, 50), at(190, 2000), at(100, 2400)]
  assert.equal(calc(1200, 50, ...past).recommendation.verdict, 'EpicDeal')
  // A bigger discount is a record even when it costs more than an earlier sale did.
  assert.equal(calc(1080, 55, ...past).recommendation.verdict, 'BuyNow')
  // A lower price at a smaller discount is not a deal: a bigger one ran this year.
  assert.equal(calc(900, 40, at(400, 2000), sale(200, 1000, 50), at(190, 2000), at(100, 1500)).recommendation.verdict, 'Wait')
})

test('a new record discount is BuyNow, and stays so for the whole sale', () => {
  const past = [at(400, 2000), sale(200, 1000, 50), at(190, 2000)]
  const { recommendation } = calc(500, 75, ...past)
  assert.equal(recommendation.verdict, 'BuyNow')
  assert.equal(recommendation.reason, '75% off, its biggest discount ever. Previous best: 50% off.')
  assert.equal(calc(500, 75, ...past, sale(6, 500, 75), sale(1, 500, 75)).recommendation.verdict, 'BuyNow')
  const firstSale = calc(1000, 50, at(400, 2000)).recommendation
  assert.deepEqual(firstSale, { verdict: 'BuyNow', reason: '50% off, its biggest discount ever.' })
})

test('matching the biggest discount is EpicDeal', () => {
  const past = [sale(600, 500, 75), at(590, 2000), sale(400, 500, 75), at(390, 2000), sale(200, 500, 75), at(190, 2000)]
  const { recommendation } = calc(500, 75, ...past, sale(6, 500, 75))
  assert.equal(recommendation.verdict, 'EpicDeal')
  assert.equal(recommendation.reason, '75% off, matching its record discount. Also this deep in May 2026 and Nov 2025.')
})

test('a new record discount is BuyNow at any size', () => {
  assert.equal(calc(1020, 49, at(400, 2000), sale(200, 1500, 25), at(190, 2000)).recommendation.verdict, 'BuyNow')
  assert.equal(calc(1900, 5, at(400, 2000)).recommendation.verdict, 'BuyNow')
})

test('full price that has never been on sale is NeverDiscounted', () => {
  const { recommendation } = calc(2000, 0, at(400, 2000), at(200, 2000))
  assert.equal(recommendation.verdict, 'NeverDiscounted')
  assert.equal(recommendation.reason, "Full price, and it's never been on sale. No sale to wait for yet.")
  // A permanent price cut is not a sale.
  assert.equal(calc(2000, 0, at(400, 3000), at(100, 2000)).recommendation.verdict, 'NeverDiscounted')
})

test('full price after past sales is Wait', () => {
  const { recommendation } = calc(2000, 0, at(400, 2000), sale(100, 1000, 50), at(90, 2000))
  assert.deepEqual(recommendation, { verdict: 'Wait', reason: 'Full price. It was 50% off in Aug 2026.' })
})

test('never discounted with short history is still NotEnoughData', () => {
  assert.equal(calc(2000, 0, at(5, 2000)).recommendation.verdict, 'NotEnoughData')
})

test('the biggest discount in a year, below the record, is GoodDeal', () => {
  const { recommendation } = calc(800, 60, at(600, 2000), sale(500, 300, 85), at(490, 2000))
  assert.equal(recommendation.verdict, 'GoodDeal')
  assert.equal(recommendation.reason, 'Biggest discount in 12 months. Only the 85% off in Jul 2025 beat it.')
})

test('a sale that was beaten recently is Wait', () => {
  const { recommendation } = calc(1000, 50, at(300, 2000), sale(100, 500, 75), at(90, 2000))
  assert.equal(recommendation.verdict, 'Wait')
  assert.equal(recommendation.reason, 'It was 75% off in Aug 2026. This sale can be beaten.')
})

test('short history is NotEnoughData even at its best', () => {
  const r = calc(500, 75, at(5, 2000))
  assert.equal(r.hasLimitedHistory, true)
  assert.equal(r.recommendation.verdict, 'NotEnoughData')
})

test('the current discount counts toward the best deals', () => {
  const r = calc(400, 80, at(400, 2000), sale(200, 500, 75), at(190, 2000))
  assert.deepEqual(r.allTimeLow, { priceCents: 400, discountPercent: 80, seenAt: NOW.toISOString() })
  assert.equal(r.recommendation.verdict, 'BuyNow')
})

test('an ongoing sale reports when it started', () => {
  const r = calc(3849, 45, at(400, 6999), sale(5, 3849, 45), sale(0, 3849, 45))
  assert.deepEqual(r.allTimeLow, { priceCents: 3849, discountPercent: 45, seenAt: daysAgo(5) })
})

test('repeated best deals report the most recent stretch', () => {
  const points = [sale(300, 3599, 40), at(290, 5999), sale(60, 3699, 40), at(50, 5999)]
  assert.deepEqual(bestDealSince(points), { priceCents: 3699, discountPercent: 40, seenAt: daysAgo(60) })
})

test('free and unavailable games', () => {
  assert.equal(calculateInsights({ isFree: true, price: null }, [], NOW).recommendation.verdict, 'Free')
  assert.equal(calc(null, 0, at(400, 2000)).recommendation.verdict, 'Unavailable')
})

test('prices in another currency are ignored', () => {
  assert.equal(calc(1000, 0, at(400, 1, 'PHP', 90), sale(300, 900, 10)).allTimeLow?.discountPercent, 10)
})

test('finds the last sale that ended, at its biggest discount', () => {
  const past = [at(400, 2000), sale(300, 500, 75), at(290, 2000), sale(100, 1500, 25), sale(95, 1000, 50), at(90, 2000)]
  const expected = { endedAt: daysAgo(90), priceCents: 1000, discountPercent: 50 }
  assert.deepEqual(calc(2000, 0, ...past).lastSale, expected)
  assert.deepEqual(calc(800, 60, ...past, sale(5, 800, 60)).lastSale, expected) // the current sale doesn't count
  assert.equal(calc(800, 60, at(400, 2000), sale(5, 800, 60)).lastSale, null)
  assert.equal(findLastSale([]), null)
})

test('a sale that ended since the last known price still counts', () => {
  const { lastSale } = calc(2000, 0, at(400, 2000), sale(5, 800, 60))
  assert.deepEqual(lastSale, { endedAt: NOW.toISOString(), priceCents: 800, discountPercent: 60 })
})

test('a past giveaway is left out of the best deals', () => {
  const past = [at(400, 2000), sale(300, 0, 100), at(290, 2000), sale(100, 1000, 50), at(90, 2000)]
  const r = calc(500, 75, ...past)
  assert.equal(r.allTimeLow?.discountPercent, 75)
  assert.deepEqual(r.recommendation, { verdict: 'BuyNow', reason: '75% off, its biggest discount ever. Previous best: 50% off.' })
  assert.equal(calc(1000, 50, ...past).recommendation.verdict, 'EpicDeal')
  assert.equal(calc(2000, 0, ...past).low12Months?.discountPercent, 50)
})

test('a giveaway running now still counts', () => {
  const r = calc(0, 100, at(400, 2000), sale(200, 1000, 50), at(190, 2000))
  assert.deepEqual(r.allTimeLow, { priceCents: 0, discountPercent: 100, seenAt: NOW.toISOString() })
  assert.equal(r.recommendation.verdict, 'BuyNow')
})

test('history that starts with a giveaway still counts as tracked', () => {
  assert.equal(calc(1000, 50, sale(40, 0, 100), at(35, 2000)).hasLimitedHistory, false)
})

test('says when a bigger discount last ended', () => {
  const past = [at(400, 2000), sale(300, 500, 75), at(290, 2000), sale(100, 1500, 25), at(90, 2000)]
  assert.equal(calc(1000, 50, ...past).biggerDiscountEndedAt, daysAgo(290))
  assert.equal(calc(400, 80, ...past).biggerDiscountEndedAt, null) // a record
  assert.equal(calc(2000, 0, ...past).biggerDiscountEndedAt, null) // not on sale
})

test('describes how the current sale compares', () => {
  const now = NOW.getTime()
  assert.equal(saleStanding({ discountPercent: 0, biggerDiscountEndedAt: daysAgo(290) }, now), null) // not on sale
  assert.equal(saleStanding({ discountPercent: 50, biggerDiscountEndedAt: null }, now), null) // a record: the verdict says so
  assert.equal(saleStanding({ discountPercent: 50, biggerDiscountEndedAt: daysAgo(10) }, now), null) // beaten this month
  assert.equal(saleStanding({ discountPercent: 50, biggerDiscountEndedAt: daysAgo(40) }, now), 'Best in 1 month')
  assert.equal(saleStanding({ discountPercent: 50, biggerDiscountEndedAt: daysAgo(290) }, now), 'Best in 9 months')
  assert.equal(saleStanding({ discountPercent: 50, biggerDiscountEndedAt: daysAgo(800) }, now), 'Best in 2 years')
})

test('verdict rules: checked in order, first match wins, with "can be beaten" when none applies', async () => {
  const { recommend, VERDICT_RULES } = await import('../src/lib/verdictRules.ts')
  const low = (discountPercent: number, seenAt = '2026-06-01T00:00:00Z') => ({ priceCents: 1000, discountPercent, seenAt })
  const point = (at: string, discountPercent: number) => ({ at, priceCents: 1000, currency: 'USD', discountPercent })
  const facts = (discount: number, allTime: number, low12: number) => ({
    isFree: false,
    price: { discountPercent: discount },
    allTimeLow: low(allTime),
    low12Months: low(low12),
    points: [point('2025-01-01T00:00:00Z', 0), point('2025-06-01T00:00:00Z', allTime), point('2025-07-01T00:00:00Z', 0), point('2026-12-01T00:00:00Z', discount)],
    hasLimitedHistory: false,
  })

  assert.equal(VERDICT_RULES.length, 6)
  assert.equal(recommend({ ...facts(50, 50, 50), isFree: true }).verdict, 'Free')
  assert.equal(recommend({ ...facts(50, 50, 50), price: null }).verdict, 'Unavailable')
  assert.equal(recommend({ ...facts(50, 50, 50), hasLimitedHistory: true }).verdict, 'NotEnoughData')
  assert.equal(recommend(facts(0, 0, 0)).verdict, 'NeverDiscounted')
  assert.equal(recommend(facts(0, 40, 20)).verdict, 'Wait')
  assert.equal(recommend(facts(60, 40, 40)).verdict, 'BuyNow')
  assert.equal(recommend(facts(40, 40, 40)).verdict, 'EpicDeal')
  assert.equal(recommend(facts(30, 40, 30)).verdict, 'GoodDeal')
  const beaten = recommend(facts(10, 40, 30))
  assert.equal(beaten.verdict, 'Wait')
  assert.match(beaten.reason, /can be beaten/)
})
