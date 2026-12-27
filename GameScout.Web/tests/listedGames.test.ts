import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { StoreGame } from '../src/api/types.ts'
import { listGames } from '../src/lib/listedGames.ts'

const game = (appId: number, discountPercent: number | null, isFree = false) =>
  ({ appId, isFree, price: discountPercent === null ? null : { currency: 'USD', finalCents: 1000 - appId, initialCents: 1000, discountPercent } }) as StoreGame
const ids = (games: StoreGame[]) => games.map((g) => g.appId)
const custom = { key: 'custom', direction: 'asc' } as const
const games = [game(1, 0), game(2, 50), game(3, null, true), game(4, 20), game(5, null)]

test('listed games: sales first, free games hidden until asked for', () => {
  const { listed, free, sorted } = listGames(games, { sort: custom, keepOrder: false, showFree: false })
  assert.deepEqual(ids(listed), [2, 4, 1, 5])
  assert.deepEqual(ids(free), [3])
  assert.deepEqual(ids(sorted), [1, 2, 3, 4, 5])
  assert.deepEqual(ids(listGames(games, { sort: custom, keepOrder: false, showFree: true }).listed), [3, 2, 4, 1, 5])
})

test('listed games: search results keep their order, free games included', () => {
  const { listed, free } = listGames(games, { sort: custom, keepOrder: true, showFree: false })
  assert.deepEqual(ids(listed), [1, 2, 3, 4, 5])
  assert.deepEqual(free, [])
})

test('listed games: the whole list is sorted before paging', () => {
  const { listed } = listGames(games, { sort: { key: 'discount', direction: 'desc' }, keepOrder: false, showFree: false })
  assert.deepEqual(ids(listed), [2, 4, 1, 5])
})

test('sorts: menu order, default directions, and saved sorts from older versions', async () => {
  const { DEFAULT_SORT, parseSort, SORTS, sortWishlist } = await import('../src/lib/sorts.ts')
  assert.deepEqual(Object.keys(SORTS), ['custom', 'price', 'discount', 'rarity'])
  assert.deepEqual(Object.values(SORTS).map((s) => s.defaultDirection), ['asc', 'asc', 'desc', 'desc'])
  assert.deepEqual(parseSort({ key: 'price', direction: 'desc' }), { key: 'price', direction: 'desc' })
  for (const bad of [null, 'price', { key: 'name', direction: 'asc' }, { key: 'price', direction: 'up' }]) assert.deepEqual(parseSort(bad), DEFAULT_SORT)
  assert.deepEqual(ids(sortWishlist(games, { key: 'price', direction: 'asc' })), [4, 2, 1, 3, 5])
  assert.deepEqual(ids(sortWishlist(games, { key: 'rarity', direction: 'asc' })), [1, 4, 2, 3, 5])
  assert.equal(sortWishlist(games, DEFAULT_SORT), games)
})
