import type { StoreGame, SuggestedGame } from '../api/types'

/**
 * Tags too broad to say what someone likes, such as Indie, Singleplayer or Great Soundtrack, and tags whose games
 * aren't suggested. Ids from Steam's tag list.
 */
const SKIPPED_TAGS = new Set([
  492, 19, 21, 597, 4182, 3871, 4191, 493, 4166, 113, 4305, 1742, 3859, 4726, 4252, 4136, 7481, 3839, 1697, 1756,
  5411, 4175, 3993, 3834, 5350, 4711, 4190, 3965, 1693, 5230, 7208, 4667, 4345, 12095, 6650, 9130,
])

export interface CommonTag {
  tagId: number
  /** How many of the games have it. */
  count: number
}

/**
 * The tags most shared by a wishlist's games, e.g. MMORPG in 5 games. A tag needs at least two games; ties go to the
 * tag that ranks higher on those games, since Steam lists each game's most-voted tags first.
 */
export function commonTags(games: Pick<StoreGame, 'tagIds'>[], limit = 3): CommonTag[] {
  const stats = new Map<number, { count: number; rank: number }>()
  for (const game of games) {
    const tagIds = game.tagIds ?? []
    tagIds.forEach((tagId, position) => {
      if (SKIPPED_TAGS.has(tagId)) return
      const stat = stats.get(tagId) ?? { count: 0, rank: 0 }
      stat.count += 1
      stat.rank += tagIds.length - position
      stats.set(tagId, stat)
    })
  }
  return [...stats]
    .filter(([, stat]) => stat.count >= 2)
    .sort(([, a], [, b]) => b.count - a.count || b.rank - a.rank)
    .slice(0, limit)
    .map(([tagId, stat]) => ({ tagId, count: stat.count }))
}

const MAX_RELEASED = 8
const MAX_UPCOMING = 4

/** Suggestions that aren't on the list already: a few released games first, then a few upcoming ones. */
export function freshPicks<T extends Pick<SuggestedGame, 'appId' | 'isComingSoon'>>(games: T[], listIds: number[]): T[] {
  const onList = new Set(listIds)
  const fresh = games.filter((game) => !onList.has(game.appId))
  return [...fresh.filter((g) => !g.isComingSoon).slice(0, MAX_RELEASED), ...fresh.filter((g) => g.isComingSoon).slice(0, MAX_UPCOMING)]
}
