import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nextPriceUpdate } from '../api/_lib/priceUpdate.js'
import { formatCountdown } from '../src/lib/format.ts'
import { gamePassKey, gamePassMatch } from '../src/lib/gamePass.ts'
import { commonTags } from '../src/lib/suggestions.ts'
import { stepAt, stepPath, summarize, toSteps } from '../src/lib/priceChart.ts'
import { limitConcurrency } from '../src/lib/limitConcurrency.ts'
import { parseProfileName, parseSteamId } from '../src/lib/steamId.ts'
import { sortByRarity } from '../src/lib/rarity.ts'
import { salesFirst } from '../src/lib/sale.ts'
import { addGame, addGuestGames, mergeWishlist, NO_CHANGES, removeGame } from '../src/lib/wishlist.ts'

const next = (iso: string) => new Date(nextPriceUpdate(Date.parse(iso))).toISOString()

test('prices expire at 10:05 AM Pacific, in winter and summer', () => {
  assert.equal(next('2026-12-17T08:00:00Z'), '2026-12-17T18:05:00.000Z')
  assert.equal(next('2026-07-01T08:00:00Z'), '2026-07-01T17:05:00.000Z')
  assert.equal(next('2026-12-17T18:05:00Z'), '2026-12-18T18:05:00.000Z')
  assert.equal(next('2027-03-13T19:00:00Z'), '2027-03-14T17:05:00.000Z') // clocks change overnight
})

test('reads Steam IDs and profile links', () => {
  const id = '76561197960287930'
  assert.equal(parseSteamId(` ${id} `), id)
  assert.equal(parseSteamId(`https://steamcommunity.com/profiles/${id}/`), id)
  for (const bad of ['', 'gabe', `${id}1`, '12345678901234567', 'https://steamcommunity.com/id/gabe']) {
    assert.equal(parseSteamId(bad), null)
  }
})

test('turns friend codes into Steam IDs', () => {
  assert.equal(parseSteamId('22202'), '76561197960287930')
  assert.equal(parseSteamId(' 222 02 '), '76561197960287930')
  assert.equal(parseSteamId('4294967295'), '76561202255233023') // the highest possible code
  assert.equal(parseSteamId('76561202255233023'), '76561202255233023')
  for (const bad of ['0', '4294967296', '12345678901', '76561202255233024', '-', '12a4']) assert.equal(parseSteamId(bad), null)
})

const steam = [
  { appId: 1, priority: 0, addedAt: '2026-01-01T00:00:00Z' },
  { appId: 2, priority: 2, addedAt: '2026-01-01T00:00:00Z' },
  { appId: 3, priority: 1, addedAt: '2026-01-01T00:00:00Z' },
  { appId: 4, priority: 0, addedAt: '2026-06-01T00:00:00Z' },
]

test('uses the Steam order, unranked games last', () => {
  assert.deepEqual(mergeWishlist(steam, NO_CHANGES), [3, 2, 4, 1])
})

test('applies added, removed and reordered games', () => {
  const changes = { ...removeGame(addGame(NO_CHANGES, 9), 2), order: [9, 1] }
  assert.deepEqual(mergeWishlist(steam, changes), [9, 1, 3, 4])
  assert.ok(mergeWishlist(steam, addGame(changes, 2)).includes(2))
})

test('puts games on sale first without changing the order otherwise', () => {
  const game = (id: number, discountPercent: number | null) => ({
    id,
    price: discountPercent === null ? null : { currency: 'PHP', finalCents: 1, initialCents: 1, discountPercent },
  })
  const games = [game(1, 0), game(2, 20), game(3, null), game(4, 90), game(5, 0)]
  assert.deepEqual(salesFirst(games).map((g) => g.id), [2, 4, 1, 3, 5])
})

test('limits how many calls run at once, also after an error', async () => {
  let active = 0
  let most = 0
  const run = limitConcurrency(async (n: number) => {
    most = Math.max(most, ++active)
    await new Promise((resolve) => setTimeout(resolve, 5))
    active--
    if (n === 1) throw new Error('boom')
    return n
  }, 3)
  const results = await Promise.allSettled([0, 1, 2, 3, 4, 5, 6, 7].map((n) => run(n)))
  assert.equal(most, 3)
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 7)
})

test("a visitor's own games join the wishlist of the Steam ID they add", () => {
  const guest = { added: [9, 2], removed: [5], order: [2, 9] }
  const changes = addGuestGames({ added: [7], removed: [9], order: [] }, guest)
  assert.deepEqual(changes, { added: [7, 9, 2], removed: [], order: [] })
  assert.deepEqual(mergeWishlist(steam, changes), [3, 2, 4, 1, 7, 9])
})

test('rarity sort: best verdict first, then biggest discount, with full-price games left in place', () => {
  const game = (name: string, verdict: string, discountPercent: number) =>
    ({ name, price: { discountPercent }, insights: { recommendation: { verdict } } }) as unknown as GameDetails
  const games = [
    game('wait', 'Wait', 90),
    game('failed', 'Failed', 95),
    game('epic 50', 'EpicDeal', 50),
    game('new', 'NotEnoughData', 10),
    game('legendary', 'BuyNow', 60),
    game('rare', 'GoodDeal', 40),
    game('epic 80', 'EpicDeal', 80),
    game('full price', 'Checking', 0),
  ]
  const names = (direction: 'asc' | 'desc') => sortByRarity(games, direction).map((g) => g.name)
  assert.deepEqual(names('desc'), ['legendary', 'epic 80', 'epic 50', 'rare', 'new', 'wait', 'failed', 'full price'])
  assert.deepEqual(names('asc'), ['wait', 'new', 'rare', 'epic 80', 'epic 50', 'legendary', 'failed', 'full price'])

  // A rare find loaded later moves up past everything above it.
  const loaded = [game('a', 'Wait', 80), game('b', 'GoodDeal', 70), game('c', 'BuyNow', 60), game('d', 'Wait', 50)]
  assert.deepEqual(sortByRarity(loaded, 'desc').map((g) => g.name), ['c', 'b', 'a', 'd'])
  // A game still checking waits at the end, and doesn't hold back the games after it.
  const loading = [game('a', 'Wait', 80), game('b', 'Checking', 70), game('c', 'BuyNow', 60), game('d', 'Checking', 50)]
  assert.deepEqual(sortByRarity(loading, 'desc').map((g) => g.name), ['c', 'a', 'b', 'd'])
})

test('profile names: the name or a /id/ link', () => {
  assert.equal(parseProfileName(' gabelogannewell '), 'gabelogannewell')
  assert.equal(parseProfileName('https://steamcommunity.com/id/gabelogannewell/'), 'gabelogannewell')
  assert.equal(parseProfileName('steamcommunity.com/id/Some_Name-1'), 'Some_Name-1')
  for (const bad of ['', 'a', 'has space', '../x', 'name?x=1', 'x'.repeat(33)]) assert.equal(parseProfileName(bad), null)
})

test('a countdown to a missing or past date is null instead of throwing', () => {
  const now = Date.parse('2026-12-22T00:00:00Z')
  assert.equal(formatCountdown('', now), null)
  assert.equal(formatCountdown('not a date', now), null)
  assert.equal(formatCountdown('2026-12-21T00:00:00Z', now), null)
  assert.equal(formatCountdown('2026-12-22T09:00:00Z', now)?.text, 'in 9h')
})

test('Game Pass matches Steam names despite trademark signs, editions and spacing', () => {
  assert.equal(gamePassKey('DOOM: The Dark Ages™'), gamePassKey('DOOM: The Dark Ages (PC)'))
  assert.equal(gamePassKey('Pokémon-like: Cassette Beasts'), 'pokemon like cassette beasts')
  assert.equal(gamePassKey('Ori and the Will of the Wisps'), gamePassKey('Ori & the Will of the Wisps'))
  assert.notEqual(gamePassKey('Hollow Knight'), gamePassKey('Hollow Knight: Silksong'))
  assert.equal(gamePassKey('Call of Duty®: WWII (Windows)'), 'call of duty wwii')
  assert.equal(gamePassKey('Diablo® IV PC'), 'diablo iv')
  assert.equal(gamePassKey('Dead by Daylight Windows'), 'dead by daylight')
  assert.equal(gamePassKey('Minecraft Legends for Windows + Launcher'), 'minecraft legends')
  assert.equal(gamePassKey('Gears of War: Ultimate Edition for Windows 10'), 'gears of war ultimate edition')
  assert.equal(gamePassKey('Assassin’s Creed® Mirage'), gamePassKey("Assassin's Creed Mirage"))

  const game = (name: string) => ({ id: name, name, url: `https://x.test/${name}`, imageUrl: null, releaseDate: null })
  const data = {
    market: 'US',
    coming: [game('New Game')],
    leaving: [game('Old Game')],
    catalog: [
      game('Old Game'),
      game('Hollow Knight: Voidheart Edition'),
      game('Hollow Knight: Silksong'),
      game('Call of Duty®: Black Ops 6 - Standard Edition (Windows)'),
      game('Avowed Standard Edition'),
      game('Control Ultimate Edition'),
    ],
  }
  assert.deepEqual(gamePassMatch(data, 'Hollow Knight'), { status: 'on', url: 'https://x.test/Hollow Knight: Voidheart Edition' })
  assert.equal(gamePassMatch(data, 'Hollow Knight: Silksong')?.url, 'https://x.test/Hollow Knight: Silksong')
  assert.equal(gamePassMatch(data, 'Call of Duty®: Black Ops 6')?.status, 'on')
  assert.equal(gamePassMatch(data, 'Avowed')?.status, 'on')
  assert.equal(gamePassMatch(data, 'Control Ultimate Edition')?.status, 'on')
  assert.equal(gamePassMatch(data, 'Control')?.status, 'on')
  assert.equal(gamePassMatch(data, 'Hollow Knight: Pale Court'), null)
  assert.equal(gamePassMatch(data, 'New Game™')?.status, 'coming')
  assert.equal(gamePassMatch(data, 'Old Game')?.status, 'leaving')
  assert.equal(gamePassMatch(data, '™'), null)
})

test('suggestions use the tags most shared by the wishlist, skipping broad ones', () => {
  const MMORPG = 1754
  const SOULS_LIKE = 29482
  const OPEN_WORLD = 1695
  const INDIE = 492
  const games = [
    { tagIds: [MMORPG, INDIE, OPEN_WORLD] },
    { tagIds: [INDIE, MMORPG] },
    { tagIds: [MMORPG, SOULS_LIKE, INDIE] },
    { tagIds: [SOULS_LIKE, OPEN_WORLD] },
    { tagIds: [999] },
    {},
  ]
  assert.deepEqual(commonTags(games), [
    { tagId: MMORPG, count: 3 },
    // Tied on count: Souls-like ranks higher on its games than Open World does.
    { tagId: SOULS_LIKE, count: 2 },
    { tagId: OPEN_WORLD, count: 2 },
  ])
  assert.deepEqual(commonTags([{ tagIds: [MMORPG] }]), [])
})

test('price chart: steps without repeats, held until now, with a summary', () => {
  const point = (at: string, priceCents: number) => ({ at, priceCents, currency: 'PHP', discountPercent: 0 })
  const now = Date.parse('2026-12-23T00:00:00Z')
  const steps = toSteps(
    [point('2026-06-01T00:00:00Z', 50000), point('2025-01-01T00:00:00Z', 100000), point('2025-03-01T00:00:00Z', 100000), point('2025-06-01T00:00:00Z', 30000), point('2027-01-01T00:00:00Z', 1)],
    now,
  )
  // Sorted, the repeated price and the future one left out, and the latest price held until now.
  assert.deepEqual(steps.map((s) => s.cents), [100000, 30000, 50000, 50000])
  assert.equal(steps.at(-1)!.t, now)
  assert.equal(stepPath(steps.slice(0, 2), (t) => (t === steps[0].t ? 0 : 10), (c) => c / 1000), 'M0.0,100.0H10.0V30.0')
  assert.equal(stepAt(steps, Date.parse('2025-07-01T00:00:00Z'))?.cents, 30000)
  assert.equal(stepAt(steps, Date.parse('2024-01-01T00:00:00Z')), null)
  assert.deepEqual(summarize(steps), { since: steps[0].t, changes: 2, lowest: steps[1], highest: 100000, current: 50000 })
  assert.equal(summarize([]), null)
})

test('cheaper elsewhere: only a lower price in Steam’s currency counts', async () => {
  const { cheaperElsewhere, copyType } = await import('../src/lib/storeDeals.ts')
  const steam = { currency: 'PHP', finalCents: 72800, initialCents: 91000, discountPercent: 20 }
  const deal = (store: string, priceCents: number, currency = 'PHP', drm: string[] = ['Steam']) => ({
    store, priceCents, regularCents: 91000, currency, discountPercent: 30, endsAt: null, drm, url: null,
  })
  const deals = [deal('Fanatical', 65000), deal('Green Man Gaming', 60000), deal('GOG', 100, 'USD', []), deal('Epic Games Store', 80000, 'PHP', [])]
  assert.equal(cheaperElsewhere(steam, deals)?.store, 'Green Man Gaming')
  assert.equal(cheaperElsewhere(steam, [deal('GOG', 100, 'USD', [])]), null) // another currency isn't compared
  assert.equal(cheaperElsewhere(steam, [deal('Epic Games Store', 80000)]), null) // dearer than Steam
  assert.equal(cheaperElsewhere(null, deals), null)
  assert.equal(cheaperElsewhere(steam, undefined), null) // saved before stores were added
  assert.deepEqual(
    [copyType(deal('Fanatical', 1)), copyType(deal('GOG', 1, 'USD', [])), copyType(deal('Epic Games Store', 1, 'PHP', []))],
    ['Steam key', 'DRM-free on GOG', 'On Epic Games'],
  )
})
