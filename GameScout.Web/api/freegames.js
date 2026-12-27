import { getEpicGiveaways } from './_lib/epic.js'
import { getGogGiveaways } from './_lib/gog.js'
import { getGogHomepageGiveaways } from './_lib/gogHomepage.js'
import { countryOf, handler } from './_lib/http.js'
import { getSteamGiveaways } from './_lib/steamGiveaways.js'

/** Epic changes its games at 11 AM Eastern, Steam and GOG whenever a giveaway starts, so check hourly. */
const SHARED_SECONDS = 60 * 60

/** GET /api/freegames → games free to keep on Steam, Epic and GOG right now, and Epic's next ones. Shared between visitors. */
export const GET = handler(
  async (_query, request) => {
    const country = countryOf(request)
    // One store failing shouldn't hide the others' games.
    // The GOG homepage comes before GOG's catalog, so a game found by both keeps the homepage's end date.
    const results = await Promise.allSettled([
      getSteamGiveaways(country),
      getEpicGiveaways(country),
      getGogHomepageGiveaways(country),
      getGogGiveaways(country),
    ])
    const found = results.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
    const games = [...new Map(found.reverse().map((game) => [game.id, game])).values()]
    // Free now first, ending soonest first; then what's coming, soonest first.
    const key = (/** @type {{ startsAt: string | null, endsAt: string | null }} */ game) =>
      game.startsAt ? `1${game.startsAt}` : `0${game.endsAt ?? '9'}`
    return games.sort((a, b) => key(a).localeCompare(key(b)))
  },
  { shared: SHARED_SECONDS },
)
