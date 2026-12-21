import { handler } from './_lib/http.js'
import { resolveProfileName } from './_lib/steam.js'

/** GET /api/resolve?name=gabelogannewell → { steamId } for that custom profile address. Not shared: it's about a user. */
export const GET = handler(async (query) => ({ steamId: await resolveProfileName(query.get('name') ?? '') }))
