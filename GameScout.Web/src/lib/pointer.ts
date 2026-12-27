import type { PointerEvent } from 'react'

/** How much a hovered card grows on each side, as a share of its width: 2.5% a side makes it 5% wider. */
const GROW = 0.025

/**
 * Pointer parallax: sets --px and --py on the element, from -1 (left, top) to 1 (right, bottom). The styles in
 * index.css decide what moves and by how much. Touch is ignored, since a finger covers what it would move.
 * Also sets --zoom-x and --zoom-y, so a hovered card grows by the same number of pixels on every side, whatever its
 * shape. One scale for both would add more to a tall card's height than to its width.
 */
export function trackPointer({ currentTarget, pointerType, clientX, clientY }: PointerEvent<HTMLElement>) {
  if (pointerType !== 'mouse') return
  const box = currentTarget.getBoundingClientRect()
  currentTarget.style.setProperty('--px', (((clientX - box.left) / box.width) * 2 - 1).toFixed(3))
  currentTarget.style.setProperty('--py', (((clientY - box.top) / box.height) * 2 - 1).toFixed(3))
  const grow = box.width * GROW
  currentTarget.style.setProperty('--zoom-x', (1 + (2 * grow) / box.width).toFixed(4))
  currentTarget.style.setProperty('--zoom-y', (1 + (2 * grow) / Math.max(box.height, 1)).toFixed(4))
}

export function resetPointer({ currentTarget }: PointerEvent<HTMLElement>) {
  currentTarget.style.removeProperty('--px')
  currentTarget.style.removeProperty('--py')
  currentTarget.style.removeProperty('--zoom-x')
  currentTarget.style.removeProperty('--zoom-y')
}
