import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from '../src/api/client.ts'
import { isWaitingOnLimit, retryDelay, shouldRetry } from '../src/lib/retry.ts'

const limited = new ApiError(429, 'ITAD is limiting requests. Try again in a few minutes.')
const noJitter = () => 0

test('a rate limit is retried several times, other client errors never', () => {
  assert.equal(shouldRetry(0, limited), true)
  assert.equal(shouldRetry(4, limited), true)
  assert.equal(shouldRetry(5, limited), false)
  assert.equal(shouldRetry(0, new ApiError(400, "That isn't a valid Steam ID.")), false)
})

test('network and server errors are retried once', () => {
  assert.equal(shouldRetry(0, new ApiError(0, "Can't reach GameScout.")), true)
  assert.equal(shouldRetry(0, new ApiError(502, 'Steam returned an error.')), true)
  assert.equal(shouldRetry(1, new ApiError(502, 'Steam returned an error.')), false)
})

test('rate limit waits grow, outlast the 5-minute window and are spread out', () => {
  const waits = [0, 1, 2, 3, 4].map((attempt) => retryDelay(attempt, limited, noJitter))
  assert.deepEqual(waits, [15_000, 30_000, 60_000, 120_000, 120_000])
  assert.ok(waits.reduce((a, b) => a + b) > 5 * 60_000)
  assert.equal(retryDelay(0, limited, () => 1), 20_000)
  assert.equal(retryDelay(0, new ApiError(502, 'Steam returned an error.'), noJitter), 1000)
})

test('only a query waiting after a rate limit counts as waiting', () => {
  assert.equal(isWaitingOnLimit({ fetchStatus: 'fetching', failureReason: limited }), true)
  assert.equal(isWaitingOnLimit({ fetchStatus: 'idle', failureReason: limited }), false)
  assert.equal(isWaitingOnLimit({ fetchStatus: 'fetching', failureReason: new ApiError(502, 'x') }), false)
  assert.equal(isWaitingOnLimit({ fetchStatus: 'fetching', failureReason: null }), false)
})
