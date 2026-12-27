import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gamesQuery, insightsQuery, topSalesQuery } from '../src/api/queries.ts'

test('price requests: the same games in any order are one request', () => {
  assert.deepEqual(gamesQuery([30, 10, 20]).queryKey, ['games', [10, 20, 30]])
  assert.deepEqual(gamesQuery([10, 20, 30]).queryKey, gamesQuery([20, 30, 10]).queryKey)
  assert.deepEqual(topSalesQuery.queryKey, ['topsales'])
})

test('verdicts: a saved verdict for the same prices is used at once, an older one is not', () => {
  const game = { appId: 7, fetchedAt: '2026-12-28T00:00:00Z' } as never
  const insights = { recommendation: { verdict: 'Wait', reason: '' } }
  const saved = (fetchedAt: string) => () => ({ 7: { game: { fetchedAt }, insights } }) as never
  const initial = (getSaved: () => never) => (insightsQuery(game, getSaved).initialData as () => unknown)()
  assert.equal(initial(saved('2026-12-28T00:00:00Z')), insights)
  assert.equal(initial(saved('2026-12-27T00:00:00Z')), undefined)
  assert.deepEqual(insightsQuery(game).queryKey, ['insights', 7, '2026-12-28T00:00:00Z'])
})
