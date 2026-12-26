import type { PriceInsights, StoreGame } from '../api/types'
import { nextPriceUpdate } from '../../api/_lib/priceUpdate.js'
import { load, save } from './storage.ts'

// Prices are kept in this browser until Steam's next daily price change.

const STORAGE_KEY = 'gamescout.prices'

/** Raise this when the saved data or the verdict rules change, so browsers drop what they saved before. */
const VERSION = 11

interface CachedGame {
  game: StoreGame
  insights: PriceInsights | null
}
interface Cache {
  version: number
  expiresAt: number
  games: Record<number, CachedGame>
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
