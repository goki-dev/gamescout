import type { Giveaway } from '../api/types'
import { formatCountdown } from './format.ts'

/** Store names, shown on each free game's tile. */
export const STORES = { steam: 'Steam', epic: 'Epic', gog: 'GOG' } as const

/** How many games are free now, leaving out the upcoming ones. */
export const countFreeNow = (games: Giveaway[]) => games.filter((game) => !game.startsAt).length

/**
 * "Free until Dec 23", "Ends in 9h" or "Free in 2 days", with the exact time for a tooltip and whether it ends soon.
 * Null when the store gave no date.
 */
export function freeWhen(game: Pick<Giveaway, 'startsAt' | 'endsAt'>, now = Date.now()) {
  const countdown = formatCountdown(game.startsAt ?? game.endsAt ?? '', now)
  if (!countdown) return null
  const isRelative = countdown.text.startsWith('in ')
  const text = game.startsAt
    ? isRelative ? `Free ${countdown.text}` : `Free from ${countdown.text}`
    : isRelative ? `Ends ${countdown.text}` : `Free until ${countdown.text}`
  return { text, title: `${game.startsAt ? 'Free from' : 'Free until'} ${countdown.exact}`, isEndingSoon: !game.startsAt && countdown.urgent }
}
