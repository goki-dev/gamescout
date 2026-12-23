import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateInsights, findLastSale, lowestSince } from '../src/lib/insights.ts'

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

test('a price carried into the window counts', () => {
  const since = new Date('2025-12-08T12:00:00Z')
  assert.deepEqual(lowestSince([at(400, 500), at(100, 2000)], since), { priceCents: 500, seenAt: since.toISOString() })
})

test('ties go to the most recent sighting', () => {
  assert.equal(lowestSince([at(300, 999), at(200, 1999), at(50, 999)])?.seenAt, daysAgo(50))
})

test('lows for each window are separate', () => {
  const r = calc(2000, 0, at(700, 300), at(690, 2000), at(300, 800), at(290, 2000), at(60, 1200), at(50, 2000))
  assert.equal(r.allTimeLow?.priceCents, 300)
  assert.equal(r.low12Months?.priceCents, 800)
  assert.equal(r.low6Months?.priceCents, 1200)
  assert.equal(r.hasLimitedHistory, false)
})

test('a new record low is BuyNow, and stays so for the whole sale', () => {
  const past = [at(400, 2000), sale(200, 1000, 50), at(190, 2000)]
  const { recommendation } = calc(500, 75, ...past)
  assert.equal(recommendation.verdict, 'BuyNow')
  assert.equal(recommendation.reason, '75% off, a new record low. Previous best: $10.00.')
  assert.equal(calc(500, 75, ...past, at(6, 500), at(1, 500)).recommendation.verdict, 'BuyNow')
  const firstSale = calc(1000, 50, at(400, 2000)).recommendation
  assert.deepEqual(firstSale, { verdict: 'BuyNow', reason: '50% off, a new record low.' })
})

test('matching the all-time low is EpicDeal', () => {
  const past = [at(600, 500), at(590, 2000), at(400, 500), at(390, 2000), at(200, 500), at(190, 2000)]
  const { recommendation } = calc(500, 75, ...past, at(6, 500))
  assert.equal(recommendation.verdict, 'EpicDeal')
  assert.equal(recommendation.reason, '75% off, matching its record low. Also this price in May 2026 and Nov 2025.')
})

test('a new record low is BuyNow at any discount', () => {
  assert.equal(calc(1020, 49, at(400, 2000), at(200, 1500), at(190, 2000)).recommendation.verdict, 'BuyNow')
  assert.equal(calc(1900, 5, at(400, 2000)).recommendation.verdict, 'BuyNow')
})

test('full price that has never been cheaper is NeverDiscounted, not BuyNow', () => {
  const { recommendation } = calc(2000, 0, at(400, 2000), at(200, 2000))
  assert.equal(recommendation.verdict, 'NeverDiscounted')
  assert.equal(recommendation.reason, "Full price, and it's never sold for less. No sale to wait for yet.")
})

test('a permanent price cut to a new low is NeverDiscounted', () => {
  assert.equal(calc(2000, 0, at(400, 3000), at(100, 2000)).recommendation.verdict, 'NeverDiscounted')
})

test('full price after past sales is Wait', () => {
  assert.equal(calc(2000, 0, at(400, 2000), at(100, 1000), at(90, 2000)).recommendation.verdict, 'Wait')
})

test('never discounted with short history is still NotEnoughData', () => {
  assert.equal(calc(2000, 0, at(5, 2000)).recommendation.verdict, 'NotEnoughData')
})

test('lowest in a year but above the all-time low is GoodDeal', () => {
  assert.equal(calc(800, 60, at(600, 2000), at(500, 300), at(490, 2000)).recommendation.verdict, 'GoodDeal')
})

test('a sale that was beaten recently is Wait', () => {
  const { recommendation } = calc(1000, 50, at(300, 2000), at(100, 500), at(90, 2000))
  assert.equal(recommendation.verdict, 'Wait')
  assert.equal(recommendation.reason, 'It dropped to $5.00 in Aug 2026. This sale can be beaten.')
})

test('short history is NotEnoughData even at its low', () => {
  const r = calc(500, 75, at(5, 2000))
  assert.equal(r.hasLimitedHistory, true)
  assert.equal(r.recommendation.verdict, 'NotEnoughData')
})

test('the current price counts toward lows', () => {
  const r = calc(400, 80, at(400, 2000), at(200, 500), at(190, 2000))
  assert.deepEqual(r.allTimeLow, { priceCents: 400, seenAt: NOW.toISOString() })
  assert.equal(r.recommendation.verdict, 'BuyNow')
})

test('an ongoing sale reports when it started', () => {
  const r = calc(3849, 45, at(400, 6999), at(5, 3849), at(0, 3849))
  assert.deepEqual(r.allTimeLow, { priceCents: 3849, seenAt: daysAgo(5) })
})

test('repeated lows report the most recent stretch', () => {
  assert.equal(lowestSince([at(300, 3599), at(290, 5999), at(60, 3599), at(50, 5999)])?.seenAt, daysAgo(60))
})

test('free and unavailable games', () => {
  assert.equal(calculateInsights({ isFree: true, price: null }, [], NOW).recommendation.verdict, 'Free')
  assert.equal(calc(null, 0, at(400, 2000)).recommendation.verdict, 'Unavailable')
})

test('prices in another currency are ignored', () => {
  assert.equal(calc(1000, 0, at(400, 1, 'PHP'), at(300, 900)).allTimeLow?.priceCents, 900)
})

test('finds the last sale that ended, with its lowest price', () => {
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

test('a past giveaway is left out of the lows', () => {
  const past = [at(400, 2000), sale(300, 0, 100), at(290, 2000), sale(100, 1000, 50), at(90, 2000)]
  const r = calc(500, 75, ...past)
  assert.equal(r.allTimeLow?.priceCents, 500)
  assert.deepEqual(r.recommendation, { verdict: 'BuyNow', reason: '75% off, a new record low. Previous best: $10.00.' })
  assert.equal(calc(1000, 50, ...past).recommendation.verdict, 'EpicDeal')
  assert.equal(calc(2000, 0, ...past).low12Months?.priceCents, 1000)
})

test('a giveaway running now still counts', () => {
  const r = calc(0, 100, at(400, 2000), sale(200, 1000, 50), at(190, 2000))
  assert.deepEqual(r.allTimeLow, { priceCents: 0, seenAt: NOW.toISOString() })
  assert.equal(r.recommendation.verdict, 'BuyNow')
})

test('history that starts with a giveaway still counts as tracked', () => {
  assert.equal(calc(1000, 50, sale(40, 0, 100), at(35, 2000)).hasLimitedHistory, false)
})
