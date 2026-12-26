import { type RefObject, useLayoutEffect, useRef } from 'react'

const MOVE = { duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
const APPEAR = { duration: 300, easing: 'ease-out' }

interface Point {
  x: number
  y: number
}

/** Where an item sits, ignoring any transform: relative to its offset parent. */
function layoutOf(el: HTMLElement): Point {
  return { x: el.offsetLeft, y: el.offsetTop }
}

/** How far a running animation has moved an item from its layout position right now. */
function offsetOf(el: HTMLElement): Point {
  const parent = el.offsetParent ?? document.documentElement
  const box = el.getBoundingClientRect()
  const parentBox = parent.getBoundingClientRect()
  return {
    x: box.left - parentBox.left - parent.clientLeft - el.offsetLeft,
    y: box.top - parentBox.top - parent.clientTop - el.offsetTop,
  }
}

/**
 * Slides list items from their old places to their new ones when `order` changes, instead of letting them jump.
 * Items are the list's children with a `data-reorder-id`. An item that's already sliding carries on from where it
 * is, so a quick second change doesn't snap back. New items fade in. Does nothing for people who prefer less motion,
 * or while `enabled` is false, as when dragging, which animates by itself.
 */
export function useReorderAnimation(listRef: RefObject<HTMLElement | null>, order: string, enabled: boolean) {
  const positions = useRef(new Map<string, Point>())
  const lastOrder = useRef(order)
  const running = useRef(new WeakMap<HTMLElement, Animation>())
  const lastList = useRef<HTMLElement | null>(null)

  // Runs after every render, so the saved positions are fresh when the order next changes.
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const items = [...list.querySelectorAll<HTMLElement>(':scope > [data-reorder-id]')]
    // Switching between cards and rows swaps the whole list, so there's nothing to slide from.
    const sameList = list === lastList.current
    const reordered = order !== lastOrder.current
    lastList.current = list
    lastOrder.current = order
    const animate = enabled && sameList && reordered && typeof list.animate === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches

    const next = new Map<string, Point>()
    for (const el of items) {
      const id = el.dataset.reorderId!
      const now = layoutOf(el)
      next.set(id, now)
      if (!animate) continue

      const before = positions.current.get(id)
      if (!before) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], APPEAR)
        continue
      }
      // Where it is on screen now: its old place, plus how far a running slide had carried it.
      const moved = offsetOf(el)
      const dx = before.x + moved.x - now.x
      const dy = before.y + moved.y - now.y
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      running.current.get(el)?.cancel()
      running.current.set(el, el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], MOVE))
    }
    positions.current = next
  })
}
