import { handler } from './_lib/handler.js'
import { steamIdOf } from './_lib/params.js'
import { getWishlist } from './_lib/steamCommunity.js'

/** GET /api/wishlist?steamid=7656119… → the user's public Steam wishlist. */
export const GET = handler(async (query) => getWishlist(steamIdOf(query)))
