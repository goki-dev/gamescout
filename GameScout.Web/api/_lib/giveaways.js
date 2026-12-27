import { getEpicGiveaways } from './epic.js'
import { getGogGiveaways } from './gog.js'
import { getGogHomepageGiveaways } from './gogHomepage.js'
import { getSteamGiveaways } from './steamGiveaways.js'

/**
 * Where free games come from, each a function of the visitor's country. Add a store with one file and one line here.
 * The GOG homepage comes before GOG's catalog, so a game found by both keeps the homepage's end date.
 */
export const GIVEAWAY_SOURCES = [getSteamGiveaways, getEpicGiveaways, getGogHomepageGiveaways, getGogGiveaways]

/** @typedef {{ id: string, startsAt: string | null, endsAt: string | null }} Giveaway */

/**
 * Every store's free games, each once: the first source to list a game wins. Free now first, ending soonest first;
 * then what's coming, soonest first. A store that failed is left out, so it doesn't hide the others' games.
 * @param {PromiseSettledResult<Giveaway[]>[]} results In the order of GIVEAWAY_SOURCES.
 */
export function mergeGiveaways(results) {
  const found = results.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
  const games = [...new Map(found.reverse().map((game) => [game.id, game])).values()]
  const key = (/** @type {Giveaway} */ game) => (game.startsAt ? `1${game.startsAt}` : `0${game.endsAt ?? '9'}`)
  return games.sort((a, b) => key(a).localeCompare(key(b)))
}
