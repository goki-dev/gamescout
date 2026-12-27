import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countFreeNow, freeWhen } from '../src/lib/giveaways.ts'
import { freshPicks } from '../src/lib/suggestions.ts'

const NOW = Date.parse('2026-12-28T04:00:00Z')
const hours = (h: number) => new Date(NOW + h * 3_600_000).toISOString()

test('free loot: counts only games free now', () => {
  assert.equal(countFreeNow([{ startsAt: null }, { startsAt: hours(5) }, { startsAt: null }] as never), 2)
})

test('free loot: says when a game is free until, or from', () => {
  const ending = freeWhen({ startsAt: null, endsAt: hours(9) }, NOW)
  assert.equal(ending?.text, 'Ends in 9h')
  assert.equal(ending?.isEndingSoon, true)
  assert.match(ending!.title, /^Free until /)

  const later = freeWhen({ startsAt: null, endsAt: hours(24 * 20) }, NOW)
  assert.match(later!.text, /^Free until /)
  assert.equal(later?.isEndingSoon, false)

  const upcoming = freeWhen({ startsAt: hours(48), endsAt: hours(24 * 9) }, NOW)
  assert.match(upcoming!.text, /^Free (in|from) /)
  assert.equal(upcoming?.isEndingSoon, false)
  assert.match(upcoming!.title, /^Free from /)
})

test('free loot: no date, no text', () => {
  assert.equal(freeWhen({ startsAt: null, endsAt: null }, NOW), null)
  assert.equal(freeWhen({ startsAt: null, endsAt: hours(-1) }, NOW), null)
})

test("Scout's picks: leaves out listed games, at most 8 released then 4 upcoming", () => {
  const game = (appId: number, isComingSoon = false) => ({ appId, isComingSoon })
  const released = Array.from({ length: 10 }, (_, i) => game(100 + i))
  const upcoming = Array.from({ length: 6 }, (_, i) => game(200 + i, true))
  const picks = freshPicks([...upcoming, ...released], [100, 200])
  assert.deepEqual(picks.map((g) => g.appId), [101, 102, 103, 104, 105, 106, 107, 108, 201, 202, 203, 204])
})
