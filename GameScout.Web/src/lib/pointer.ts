import type { PointerEvent } from 'react'

/**
 * Pointer parallax: sets --px and --py on the element, from -1 (left, top) to 1 (right, bottom). The styles in
 * index.css decide what moves and by how much. Touch is ignored, since a finger covers what it would move.
 */
export function trackPointer({ currentTarget, pointerType, clientX, clientY }: PointerEvent<HTMLElement>) {
  if (pointerType !== 'mouse') return
  const box = currentTarget.getBoundingClientRect()
  currentTarget.style.setProperty('--px', (((clientX - box.left) / box.width) * 2 - 1).toFixed(3))
  currentTarget.style.setProperty('--py', (((clientY - box.top) / box.height) * 2 - 1).toFixed(3))
}

export function resetPointer({ currentTarget }: PointerEvent<HTMLElement>) {
  currentTarget.style.removeProperty('--px')
  currentTarget.style.removeProperty('--py')
}
