import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Giveaway } from '../api/types'
import { formatCountdown } from '../lib/format'

export const STORES = { steam: 'Steam', epic: 'Epic', gog: 'GOG' } as const

/** Games free to keep on Steam and Epic. Asks only while `enabled`, so a closed section loads nothing. */
export function useFreeGames(enabled: boolean) {
  // The server checks hourly, so there's no point asking more often.
  return useQuery({ queryKey: ['freegames'], queryFn: api.getFreeGames, staleTime: 30 * 60_000, enabled })
}

/** How many games are free now, leaving out the upcoming ones. */
export const countFreeNow = (games: Giveaway[]) => games.filter((game) => !game.startsAt).length

/** "Free until Dec 23", "Ends in 9h" or "Free in 2 days", with the exact time on hover. */
export function FreeWhen({ game }: { game: Giveaway }) {
  const countdown = formatCountdown(game.startsAt ?? game.endsAt ?? '')
  if (!countdown) return null
  const isRelative = countdown.text.startsWith('in ')
  const text = game.startsAt
    ? isRelative ? `Free ${countdown.text}` : `Free from ${countdown.text}`
    : isRelative ? `Ends ${countdown.text}` : `Free until ${countdown.text}`
  return (
    <span
      title={`${game.startsAt ? 'Free from' : 'Free until'} ${countdown.exact}`}
      className={`mt-0.5 block text-xs leading-tight ${!game.startsAt && countdown.urgent ? 'font-medium text-amber-300' : 'text-ink-500'}`}
    >
      {text}
    </span>
  )
}
