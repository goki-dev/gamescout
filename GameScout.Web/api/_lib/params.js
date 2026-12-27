// Reading what the browser sent: query values and the visitor's country.
import { HttpError } from './httpError.js'

/** The steamid in the query. */
export function steamIdOf(/** @type {URLSearchParams} */ query) {
  const steamId = query.get('steamid') ?? ''
  // Newer accounts have IDs that start with 765612 instead of 7656119.
  if (!/^76561(19|20)\d{10}$/.test(steamId)) throw new HttpError(400, "That isn't a valid Steam ID.")
  return steamId
}

/** Up to `max` Steam app ids from the `appids` query, without repeats. */
export function appIdsOf(/** @type {URLSearchParams} */ query, max = 50) {
  const raw = (query.get('appids') ?? '').split(',')
  if (raw.length > max || !raw.every((id) => /^[1-9]\d{0,9}$/.test(id))) {
    throw new HttpError(400, `appids must be 1 to ${max} Steam app ids.`)
  }
  return [...new Set(raw.map(Number))]
}

/** Two-letter store region from the visitor's location. Vercel adds this header; it's missing in local dev. */
export function countryOf(/** @type {Request} */ request) {
  const country = request.headers.get('x-vercel-ip-country') ?? 'PH'
  return /^[A-Z]{2}$/i.test(country) ? country.toUpperCase() : 'PH'
}
