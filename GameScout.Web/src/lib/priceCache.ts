import type { PriceInsights, StoreGame } from '../api/types'
import { load, save } from './storage.ts'

// Prices are kept in this browser until Steam's next daily price change.

const STORAGE_KEY = 'gamescout.prices'

/** Raise this when the saved data or the verdict rules change, so browsers drop what they saved before. */
const VERSION = 4

/** Steam changes prices at 10:00 AM Pacific; the extra minutes give it time to finish. */
const UPDATE_MINUTE_OF_DAY = 10 * 60 + 5

interface CachedGame {
  game: StoreGame
  insights: PriceInsights | null
}
interface Cache {
  version: number
  expiresAt: number
  games: Record<number, CachedGame>
}

const pacificClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
})

function isUpdateTime(time: number) {
  const parts = pacificClock.formatToParts(time)
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return value('hour') * 60 + value('minute') === UPDATE_MINUTE_OF_DAY
}

/** The next 10:05 AM Pacific after `now`, in milliseconds. */
export function nextPriceUpdate(now = Date.now()): number {
  // Stepping through real time in 5-minute ticks gets daylight saving changes right.
  const step = 5 * 60_000
  let time = Math.floor(now / step) * step + step
  while (!isUpdateTime(time)) time += step
  return time
}

function read(): Cache {
  const cache = load(STORAGE_KEY) as Cache | null
  return cache?.version === VERSION && cache.expiresAt > Date.now()
    ? cache
    : { version: VERSION, expiresAt: nextPriceUpdate(), games: {} }
}

export function cachedGames() {
  return read().games
}

/** Saving a fresh price also drops the game's old verdict, which was based on the old price. */
export function cacheGames(games: StoreGame[]) {
  const cache = read()
  for (const game of games) cache.games[game.appId] = { game, insights: null }
  save(STORAGE_KEY, cache)
}

export function cacheInsights(game: StoreGame, insights: PriceInsights) {
  const cache = read()
  if (cache.games[game.appId]?.game.fetchedAt !== game.fetchedAt) return
  cache.games[game.appId] = { game, insights }
  save(STORAGE_KEY, cache)
}

export function clearPriceCache() {
  save(STORAGE_KEY, null)
}
