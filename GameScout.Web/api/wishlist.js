import { handler, HttpError } from './_lib/http.js'
import { getWishlist } from './_lib/steam.js'

/** GET /api/wishlist?steamid=7656119… → the user's public Steam wishlist. */
export const GET = handler(async (query) => {
  const steamId = query.get('steamid') ?? ''
  if (!/^7656119\d{10}$/.test(steamId)) throw new HttpError(400, "That isn't a valid Steam ID.")
  return getWishlist(steamId)
})
