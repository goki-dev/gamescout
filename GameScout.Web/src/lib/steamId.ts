/** A Steam ID is this number plus the account number, which Steam shows as the friend code. */
const FIRST_STEAM_ID = 76561197960265728n
const MAX_FRIEND_CODE = 2n ** 32n - 1n

/**
 * Reads a Steam ID from what the user typed: a 17-digit Steam ID, a /profiles/ link or a friend code of up to
 * 10 digits. Returns null for anything else.
 */
export function parseSteamId(input: string): string | null {
  const text = input.trim().replace(/^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/profiles\/(\d{17})\/?$/, '$1')
  const digits = text.replace(/[\s-]/g, '')

  if (/^\d{17}$/.test(digits)) return isFriendCode(BigInt(digits) - FIRST_STEAM_ID) ? digits : null
  if (/^\d{1,10}$/.test(digits) && isFriendCode(BigInt(digits))) return String(FIRST_STEAM_ID + BigInt(digits))
  return null
}

/**
 * Reads a custom profile name from what the user typed: the name itself, or a steamcommunity.com/id/ link.
 * Only checks the form; the server asks Steam whether the profile exists.
 */
export function parseProfileName(input: string): string | null {
  const name = input.trim().replace(/^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/id\/([^/?#]+)\/?$/, '$1')
  return /^[A-Za-z0-9_-]{2,32}$/.test(name) ? name : null
}

function isFriendCode(value: bigint) {
  return value > 0n && value <= MAX_FRIEND_CODE
}
