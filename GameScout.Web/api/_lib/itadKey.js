import { HttpError } from './http.js'

/**
 * GameScout and the Wishlist Lows browser extension are separate ITAD apps, each with its own key. A request uses the
 * key of the app that sent it, and never borrows the other app's key, even when its own has hit ITAD's limit.
 *
 * The extension names itself in the X-GameScout-App header. Chrome sends no Origin header from an extension's
 * background script, so the origin can't be used. Anyone can send the header, so watch both keys' usage on ITAD.
 */
const APPS = [
  {
    variable: 'ITAD_EXTENSION_KEY',
    sentBy: (/** @type {Request} */ request) => request.headers.get('x-gamescout-app') === 'wishlist-lows',
  },
  { variable: 'ITAD_API_KEY', sentBy: () => true },
]

/** The ITAD key for the app that sent `request`. */
export function itadKeyFor(/** @type {Request} */ request) {
  const { variable } = APPS.find((app) => app.sentBy(request)) ?? APPS[APPS.length - 1]
  const key = process.env[variable]
  if (!key) throw new HttpError(500, `${variable} is not set on the server.`)
  return key
}
