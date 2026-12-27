import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { GET as history } from '../api/history.js'
import { GET as ids } from '../api/ids.js'
import { toGame } from '../api/_lib/gameRecord.js'
import { mergeGiveaways } from '../api/_lib/giveaways.js'

// The Wishlist Lows extension (goki-dev/steam-wishlist-lows) calls /api/ids and /api/history and reads these exact
// fields. Changing them breaks the extension for everyone who has it installed.

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})
const fromExtension = (path: string) =>
  new Request(`https://x.test/api/${path}`, { headers: { 'x-vercel-ip-country': 'PH', 'x-gamescout-app': 'wishlist-lows' } })

test('extension: /api/ids maps every asked app id to an ITAD id or null', async () => {
  process.env.ITAD_API_KEY = 'secret'
  globalThis.fetch = (async () => Response.json({ 'app/570': 'aaaaaaaa-0000-0000-0000-000000000570', 'app/1': null })) as typeof fetch
  const response = await ids(fromExtension('ids?appids=570,1'))
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { 570: 'aaaaaaaa-0000-0000-0000-000000000570', 1: null })
})

test('extension: /api/history points have at, priceCents and discountPercent, oldest first', async () => {
  process.env.ITAD_API_KEY = 'secret'
  const entry = (timestamp: string, amount: number, cut: number) => ({ timestamp, deal: { price: { amount, currency: 'USD' }, cut } })
  globalThis.fetch = (async () => Response.json([entry('2025-06-01T00:00:00Z', 10, 75), entry('2024-01-01T00:00:00Z', 40, 0)])) as typeof fetch
  const response = await history(fromExtension('history?id=aaaaaaaa-0000-0000-0000-000000000570'))
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), [
    { at: '2024-01-01T00:00:00.000Z', priceCents: 4000, currency: 'USD', discountPercent: 0 },
    { at: '2025-06-01T00:00:00.000Z', priceCents: 1000, currency: 'USD', discountPercent: 75 },
  ])
})

test('extension: a busy ITAD is a 429 with { error }, which the extension waits out', async () => {
  process.env.ITAD_API_KEY = 'secret'
  globalThis.fetch = (async () => new Response('{}', { status: 429 })) as typeof fetch
  const response = await history(fromExtension('history?id=aaaaaaaa-0000-0000-0000-000000000570'))
  assert.equal(response.status, 429)
  assert.equal(typeof (await response.json()).error, 'string')
})

test('game record: a game neither Steam nor ITAD knows still has a name and store link', () => {
  const game = toGame(42, undefined, undefined, '2026-12-28T00:00:00Z')
  assert.equal(game.name, 'App 42')
  assert.equal(game.storeUrl, 'https://store.steampowered.com/app/42/')
  assert.equal(game.price, null)
  assert.deepEqual(game.storeDeals, [])
})

test('free games: first source wins, failed stores skipped, free now before upcoming', () => {
  const game = (id: string, startsAt: string | null, endsAt: string | null, from: string) => ({ id, startsAt, endsAt, from })
  const merged = mergeGiveaways([
    { status: 'fulfilled', value: [game('a', null, '2027-01-05', 'first'), game('b', '2027-01-02', '2027-01-09', 'first')] },
    { status: 'rejected', reason: new Error('down') },
    { status: 'fulfilled', value: [game('a', null, '2027-01-01', 'second'), game('c', null, '2027-01-03', 'second')] },
  ])
  assert.deepEqual(merged.map((g) => `${g.id}:${g.from}`), ['c:second', 'a:first', 'b:first'])
})
