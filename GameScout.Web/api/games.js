import { toGame } from './_lib/gameRecord.js'
import { handler } from './_lib/handler.js'
import { getPrices } from './_lib/itad.js'
import { appIdsOf, countryOf } from './_lib/params.js'
import { sharedCache } from './_lib/sharedCache.js'
import { sharedGames } from './_lib/sharedGames.js'
import { getStoreItems } from './_lib/steamStore.js'

/**
 * GET /api/games?appids=1145350,570 → names, images and review scores from Steam, current prices on Steam and other
 * stores from ITAD. Games another visitor from the same country loaded since Steam's last price change come from the
 * shared cache, with no request to Steam or ITAD.
 * @param {Parameters<typeof sharedGames>[3]} cache Vercel's Runtime Cache; tests pass their own.
 */
export function gamesHandler(cache = sharedCache) {
  return handler(async (query, request) => {
    const country = countryOf(request)
    return sharedGames(
      appIdsOf(query),
      country,
      async (appIds) => {
        const [items, prices] = await Promise.all([getStoreItems(appIds, country), getPrices(appIds, country)])
        const fetchedAt = new Date().toISOString()
        // A game Steam didn't return may only be missing for a moment, so it isn't shared.
        return appIds.map((appId) => ({ game: toGame(appId, items.get(appId), prices.get(appId), fetchedAt), share: items.has(appId) }))
      },
      cache,
    )
  })
}

export const GET = gamesHandler()
