import { handler, steamIdOf } from './_lib/http.js'
import { getWishlist } from './_lib/steamCommunity.js'

/** GET /api/wishlist?steamid=7656119… → the user's public Steam wishlist. */
export const GET = handler(async (query) => getWishlist(steamIdOf(query)))
