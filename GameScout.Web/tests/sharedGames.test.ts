import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSharedCache } from '../api/_lib/sharedCache.js'
import { sharedGames } from '../api/_lib/sharedGames.js'

/** Vercel's Runtime Cache, in memory, remembering how long each entry was kept for. */
function memoryCache() {
  const entries = new Map<string, unknown>()
  const ttls: number[] = []
  return {
    entries,
    ttls,
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: unknown, seconds: number) => {
      entries.set(key, value)
      ttls.push(seconds)
    },
  }
}

/** Stands in for Steam and ITAD, counting each time they're asked. */
function source() {
  const asked: number[][] = []
  const load = async (appIds: number[]) => {
    asked.push(appIds)
    return appIds.map((appId) => ({ game: { appId, price: appId * 10 }, share: true }))
  }
  return { asked, load }
}

test('shared prices: a second visitor gets the first one\'s games without asking Steam or ITAD', async () => {
  const cache = memoryCache()
  const first = source()
  const second = source()
  assert.deepEqual(await sharedGames([1, 2], 'PH', first.load, cache), [{ appId: 1, price: 10 }, { appId: 2, price: 20 }])
  assert.deepEqual(await sharedGames([2, 1], 'PH', second.load, cache), [{ appId: 2, price: 20 }, { appId: 1, price: 10 }])
  assert.deepEqual(first.asked, [[1, 2]])
  assert.deepEqual(second.asked, [])
})

test('shared prices: only games nobody loaded yet are asked for, in one request', async () => {
  const cache = memoryCache()
  await sharedGames([1, 2], 'PH', source().load, cache)
  const next = source()
  const games = await sharedGames([3, 1, 4, 2], 'PH', next.load, cache)
  assert.deepEqual(games.map((g) => g.appId), [3, 1, 4, 2])
  assert.deepEqual(next.asked, [[3, 4]])
})

test('shared prices: each country has its own, kept until Steam\'s next price change', async () => {
  const cache = memoryCache()
  await sharedGames([1], 'PH', source().load, cache)
  const us = source()
  await sharedGames([1], 'US', us.load, cache)
  assert.deepEqual(us.asked, [[1]])
  assert.equal(cache.entries.size, 2)
  for (const ttl of cache.ttls) assert.ok(ttl > 0 && ttl <= 24 * 60 * 60 + 300, `kept for ${ttl}s`)
})

test('shared prices: games marked not worth sharing are returned but not kept', async () => {
  const cache = memoryCache()
  const load = async (appIds: number[]) => appIds.map((appId) => ({ game: { appId }, share: appId !== 2 }))
  assert.equal((await sharedGames([1, 2], 'PH', load, cache)).length, 2)
  assert.equal(cache.entries.size, 1)
})

test('shared cache: a failing or missing cache counts as nothing saved, never as an error', async () => {
  const broken = createSharedCache(() => ({
    get: async () => {
      throw new Error('paused')
    },
    set: async () => {
      throw new Error('paused')
    },
  }))
  assert.equal(await broken.get('x'), null)
  await broken.set('x', 1, 60)

  const offVercel = createSharedCache(() => null)
  assert.equal(await offVercel.get('x'), null)
  await offVercel.set('x', 1, 60)

  const { asked, load } = source()
  assert.equal((await sharedGames([1], 'PH', load, broken)).length, 1)
  assert.deepEqual(asked, [[1]])
})
