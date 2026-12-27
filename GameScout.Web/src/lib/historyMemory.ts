import { api } from '../api/client.ts'
import type { PricePoint } from '../api/types'
import { limitConcurrency } from './limitConcurrency.ts'

// History is one request per game, so don't send a whole wishlist's worth at once.
const getHistory = limitConcurrency(api.getHistory, 6)
/** Histories asked for during this visit, kept in memory so the price chart reuses the verdict's download. */
const histories = new Map<string, Promise<PricePoint[]>>()

/** A game's price history: from memory if this visit already has it, otherwise from `/api/history`. */
export function loadHistory(itadId: string): Promise<PricePoint[]> {
  let history = histories.get(itadId)
  if (!history) {
    history = getHistory(itadId)
    histories.set(itadId, history)
    // A failed request isn't kept, so the next look tries again.
    history.catch(() => histories.delete(itadId))
  }
  return history
}
