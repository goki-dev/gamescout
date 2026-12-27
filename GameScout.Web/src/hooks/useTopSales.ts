import { useQuery } from '@tanstack/react-query'
import { topSalesQuery } from '../api/queries'
import { type GameListState, useGameList } from './useGameList'

/** Steam's best-selling games that are on sale. */
export function useTopSales(): GameListState {
  const steam = useQuery(topSalesQuery)
  const list = useGameList(steam.data ?? [], steam)
  // A sale can end between Steam's list and the price check.
  return { ...list, games: list.games.filter((game) => (game.price?.discountPercent ?? 0) > 0) }
}
