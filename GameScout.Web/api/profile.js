import { handler } from './_lib/handler.js'
import { steamIdOf } from './_lib/params.js'
import { getProfile } from './_lib/steamCommunity.js'

/** GET /api/profile?steamid=7656119… → the user's Steam name and avatar. */
export const GET = handler(async (query) => getProfile(steamIdOf(query)))
