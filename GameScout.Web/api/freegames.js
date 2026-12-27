import { GIVEAWAY_SOURCES, mergeGiveaways } from './_lib/giveaways.js'
import { handler } from './_lib/handler.js'
import { countryOf } from './_lib/params.js'

/** Epic changes its games at 11 AM Eastern, Steam and GOG whenever a giveaway starts, so check hourly. */
const SHARED_SECONDS = 60 * 60

/** GET /api/freegames → games free to keep on Steam, Epic and GOG right now, and Epic's next ones. Shared between visitors. */
export const GET = handler(
  async (_query, request) => {
    const country = countryOf(request)
    return mergeGiveaways(await Promise.allSettled(GIVEAWAY_SOURCES.map((source) => source(country))))
  },
  { shared: SHARED_SECONDS },
)
