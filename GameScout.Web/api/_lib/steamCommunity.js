import { fetchJson, fetchText } from './http.js'
import { HttpError } from './httpError.js'

/** A user's public wishlist. Steam sends the same empty answer for private and empty wishlists. */
export async function getWishlist(/** @type {string} */ steamId) {
  const data = await fetchJson(`https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=${steamId}`, 'Steam')
  return (data?.response?.items ?? []).map((/** @type {any} */ item) => ({
    appId: item.appid,
    /** 1 is the top of the list; 0 means the user never ranked it. */
    priority: item.priority ?? 0,
    addedAt: new Date((item.date_added ?? 0) * 1000).toISOString(),
  }))
}

/**
 * A user's name and avatar from their profile's XML page, which needs no API key. The page also has personal
 * details such as location, so return only what the site shows.
 */
export async function getProfile(/** @type {string} */ steamId) {
  const xml = await fetchText(`https://steamcommunity.com/profiles/${steamId}/?xml=1`, 'Steam')
  const value = (/** @type {string} */ tag) =>
    new RegExp(`<${tag}>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>`).exec(xml)?.[1].trim()
  const name = value('steamID')
  // Unknown accounts get an ordinary web page instead of XML.
  if (!name) throw new HttpError(404, "Steam didn't return a profile for that ID.")
  const avatarUrl = value('avatarMedium') ?? ''
  return { name, avatarUrl: avatarUrl.startsWith('https://') ? avatarUrl : null }
}

/** Steam's rule for custom profile addresses (steamcommunity.com/id/<name>), a little looser on length. */
export const PROFILE_NAME = /^[A-Za-z0-9_-]{2,32}$/

/** The Steam ID behind a custom profile address, from the same XML page as the profile. Needs no API key. */
export async function resolveProfileName(/** @type {string} */ name) {
  if (!PROFILE_NAME.test(name)) throw new HttpError(400, "That isn't a valid Steam profile name.")
  const xml = await fetchText(`https://steamcommunity.com/id/${name}/?xml=1`, 'Steam')
  const steamId = /<steamID64>\s*(\d{17})\s*<\/steamID64>/.exec(xml)?.[1]
  if (!steamId) throw new HttpError(404, `No Steam profile is at steamcommunity.com/id/${name}.`)
  return steamId
}
