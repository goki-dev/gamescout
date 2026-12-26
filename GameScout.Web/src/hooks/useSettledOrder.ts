import { useEffect, useState } from 'react'

/**
 * Holds a list's order until it has stopped changing for `delayMs`, then switches to it in one go. Items not in the
 * held order go at the end, in the order given. Verdicts arrive one by one, so without this a sorted list would
 * shuffle once per verdict. Returns the items as given while `enabled` is false.
 */
export function useSettledOrder<T extends { appId: number }>(items: T[], delayMs: number, enabled: boolean): T[] {
  const order = items.map((item) => item.appId).join(',')
  const [settled, setSettled] = useState(order)

  useEffect(() => {
    if (order === settled) return
    const timer = setTimeout(() => setSettled(order), enabled ? delayMs : 0)
    return () => clearTimeout(timer)
  }, [order, settled, delayMs, enabled])

  if (!enabled) return items
  const byId = new Map(items.map((item) => [item.appId, item]))
  const held = settled ? settled.split(',').flatMap((id) => byId.get(Number(id)) ?? []) : []
  const heldIds = new Set(held.map((item) => item.appId))
  return [...held, ...items.filter((item) => !heldIds.has(item.appId))]
}
