import { handler, steamIdOf } from './_lib/http.js'
import { getProfile } from './_lib/steam.js'

/** GET /api/profile?steamid=7656119… → the user's Steam name and avatar. */
export const GET = handler(async (query) => getProfile(steamIdOf(query)))
