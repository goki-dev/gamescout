/** Reads a Steam ID from what the user typed: the 17-digit ID itself or a /profiles/ link. */
export function parseSteamId(input: string): string | null {
  return /^(?:(?:https?:\/\/)?steamcommunity\.com\/profiles\/)?(7656119\d{10})\/?$/.exec(input.trim())?.[1] ?? null
}
