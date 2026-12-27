import type { PointerEvent } from 'react'

/** Matches the hover transition in index.css, plus a little, so the card is back in place before it's swapped. */
const SETTLE_MS = 230

const leaving = new WeakMap<HTMLElement, number>()

/** Changes classes without animating the change, so a swap between two looks that match stays invisible. */
function snap(el: HTMLElement, change: () => void) {
  el.classList.add('loot-snap')
  change()
  void el.offsetHeight // Applies the change now, while transitions are off.
  el.classList.remove('loot-snap')
}

function wantsMotion() {
  return matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches
}

/**
 * On hover, swaps a card to double-size drawing (loot-hd in index.css), then zooms and tilts it, so its text stays
 * sharp while tilted. Mouse only, and only on cards with loot-hover (not while dragging).
 */
export function startCrisp({ currentTarget: li, pointerType }: PointerEvent<HTMLElement>) {
  if (pointerType !== 'mouse' || !li.classList.contains('loot-hover') || !wantsMotion()) return
  clearTimeout(leaving.get(li))
  leaving.delete(li)
  if (!li.classList.contains('loot-hd')) {
    snap(li, () => {
      li.style.setProperty('--card-height', `${li.offsetHeight}px`)
      li.classList.add('loot-hd')
    })
  }
  // Next frame, so the zoom animates from the swapped look instead of jumping.
  requestAnimationFrame(() => {
    if (li.matches(':hover')) li.classList.add('loot-zoomed')
  })
}

/** Zooms the card back, then swaps it back to normal drawing once it's still. */
export function endCrisp({ currentTarget: li }: PointerEvent<HTMLElement>) {
  li.classList.remove('loot-zoomed')
  if (!li.classList.contains('loot-hd')) return
  clearTimeout(leaving.get(li))
  leaving.set(
    li,
    window.setTimeout(() => {
      leaving.delete(li)
      snap(li, () => {
        li.classList.remove('loot-hd')
        li.style.removeProperty('--card-height')
      })
    }, SETTLE_MS),
  )
}
