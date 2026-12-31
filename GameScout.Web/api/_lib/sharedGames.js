import { secondsUntilPriceUpdate } from './priceUpdate.js'
import { sharedCache } from './sharedCache.js'

/** Raise this whenever the game record (gameRecord.js) changes shape, so saved records from before aren't served. */
const RECORD_VERSION = 1

/** One entry per game and country: prices and sales differ by country. */
const keyOf = (/** @type {string} */ country, /** @type {number} */ appId) => `game:${RECORD_VERSION}:${country}:${appId}`

/** @typedef {{ appId: number }} GameRecord */
/** @typedef {{ game: GameRecord, share: boolean }} Loaded */

/**
 * Games from the shared cache, asking `load` only for those no visitor from this country loaded since Steam's last
 * price change. Loaded games are shared until the next one, except those `load` marks as not worth sharing.
 * @param {number[]} appIds
 * @param {string} country
 * @param {(missing: number[]) => Promise<Loaded[]>} load
 * @param {{ get(key: string): Promise<any>, set(key: string, value: unknown, seconds: number): Promise<void> }} [cache]
 * @returns {Promise<GameRecord[]>} In the order of `appIds`.
 */
export async function sharedGames(appIds, country, load, cache = sharedCache) {
  const saved = await Promise.all(appIds.map((appId) => cache.get(keyOf(country, appId))))
  const missing = appIds.filter((_, i) => !saved[i])
  const loaded = missing.length > 0 ? await load(missing) : []

  const seconds = secondsUntilPriceUpdate()
  await Promise.all(loaded.filter(({ share }) => share).map(({ game }) => cache.set(keyOf(country, game.appId), game, seconds)))

  const byId = new Map([...saved.filter(Boolean), ...loaded.map(({ game }) => game)].map((game) => [game.appId, game]))
  return appIds.flatMap((appId) => byId.get(appId) ?? [])
}
