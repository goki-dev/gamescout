import type { GamePassChanges } from '../api/types'

export type GamePassStatus = 'on' | 'coming' | 'leaving'
export interface GamePassMatch {
  status: GamePassStatus
  url: string
}

/** Labels Microsoft adds for its PC store, e.g. "(Windows)", "PC", "for Windows 10 + Launcher". */
const PLATFORM = /\s*(\((windows( 10)?|pc|game preview)\)|[-–:]?\s*(for )?(windows( 10)?|pc)( edition)?( \+ launcher)?)\s*$/
/** A last part naming an edition, e.g. ": Voidheart Edition" or " - Standard Edition". */
const EDITION_PART = /\s*[:–—-]\s*[^:–—-]*\bedition$/
const EDITION_WORDS =
  /\s+(digital )?(standard|definitive|ultimate|anniversary|complete|gold|deluxe|enhanced|legacy|premium|special|game of the year|goty)( 40th anniversary)? edition$/

function clean(name: string): string {
  let text = name
    // Before normalizing, which would turn ™ into the letters TM.
    .replace(/[™®©]/g, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .trim()
  for (let i = 0; i < 2; i++) text = text.replace(PLATFORM, '')
  return text
}

const toKey = (text: string) => text.replace(/&/g, ' and ').replace(/'/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

/**
 * A game's name, reduced so Steam's and Microsoft's spellings of the same game match, e.g.
 * "DOOM Eternal (PC)" and "DOOM Eternal". Xbox and Steam don't share game IDs.
 */
export function gamePassKey(name: string): string {
  return toKey(clean(name))
}

/** The same without an edition, so "Hollow Knight: Voidheart Edition" also matches "Hollow Knight". */
function baseKey(name: string): string {
  return toKey(clean(name).replace(EDITION_PART, '').replace(EDITION_WORDS, ''))
}

const indexes = new WeakMap<GamePassChanges, Map<string, GamePassMatch>>()

/** Built once per answer from the server, then shared by every card. Full names win over names without an edition. */
function indexOf(data: GamePassChanges): Map<string, GamePassMatch> {
  let index = indexes.get(data)
  if (index) return index
  const full = new Map<string, GamePassMatch>()
  const base = new Map<string, GamePassMatch>()
  const add = (name: string, match: GamePassMatch, replace: boolean) => {
    for (const [map, key] of [
      [full, gamePassKey(name)],
      [base, baseKey(name)],
    ] as const) {
      if (key && (replace || !map.has(key))) map.set(key, match)
    }
  }
  for (const game of data.catalog) add(game.name, { status: 'on', url: game.url }, false)
  for (const game of data.coming) add(game.name, { status: 'coming', url: game.url }, false)
  for (const game of data.leaving) add(game.name, { status: 'leaving', url: game.url }, true)
  index = new Map([...[...base].map(([key, match]) => [`base:${key}`, match] as const), ...full])
  indexes.set(data, index)
  return index
}

/** Whether a Steam game is on Game Pass, coming to it or leaving it, matched by name. */
export function gamePassMatch(data: GamePassChanges, name: string): GamePassMatch | null {
  const index = indexOf(data)
  const key = gamePassKey(name)
  if (!key) return null
  return index.get(key) ?? index.get(`base:${key}`) ?? index.get(`base:${baseKey(name)}`) ?? null
}
