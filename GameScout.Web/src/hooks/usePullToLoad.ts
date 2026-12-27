import { type RefObject, useEffect, useRef, useState } from 'react'

/** How much extra space to scroll through past the list before loading: about six mouse-wheel notches. */
export const PULL_ZONE = 600
/** How far the list seems to move at a full pull. The rest of the scroll is held back, which feels like resistance. */
const MAX_STRETCH = 140
/** A pull that stops this long springs back. Long enough to read the footer's text. */
const RELAX_MS = 1200

/** How far the list seems to move for a pull from 0 to 1: fast at first, then slower and slower, like stretching. */
function stretchOf(pull: number): number {
  return MAX_STRETCH * (1 - (1 - pull) ** 2.5)
}

/** Where an element starts on the page, ignoring transforms, so moving the list doesn't move the measurement. */
function pageTop(el: HTMLElement): number {
  let top = 0
  for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop
  return top
}

interface Pull {
  /** How far into the pull zone the visitor has scrolled, from 0 to 1. */
  pull: number
  /** How far to move the list down, in pixels, so it only creeps up while scrolling through the zone. */
  holdBack: number
}

/**
 * Rubber-band loading. `zoneRef` is an empty block of PULL_ZONE pixels after the list. Scrolling into it, by wheel,
 * scroll bar, keyboard or touch, is a pull: the list is held back so it creeps up, and reaching the end of the zone
 * calls `onLoad`. A pull that stops early scrolls back to the end of the list.
 */
export function usePullToLoad(zoneRef: RefObject<HTMLElement | null>, enabled: boolean, onLoad: () => void): Pull {
  const [state, setState] = useState<Pull>({ pull: 0, holdBack: 0 })
  const onLoadRef = useRef(onLoad)
  useEffect(() => {
    onLoadRef.current = onLoad
  })

  useEffect(() => {
    const zone = zoneRef.current
    if (!enabled || !zone) return
    const resists = matchMedia('(prefers-reduced-motion: no-preference)').matches
    let frame = 0
    let relax: ReturnType<typeof setTimeout> | undefined

    function update() {
      frame = 0
      const start = pageTop(zone!) - window.innerHeight
      const into = Math.min(Math.max(window.scrollY - start, 0), PULL_ZONE)
      const pull = into / PULL_ZONE
      const stretch = stretchOf(pull)
      clearTimeout(relax)

      if (into >= PULL_ZONE - 2) {
        // Keep what's on screen where it is, without the hold-back, then load: the new games appear below.
        window.scrollTo({ top: start + (resists ? stretch : PULL_ZONE), behavior: 'instant' })
        setState({ pull: 0, holdBack: 0 })
        onLoadRef.current()
        return
      }
      setState({ pull, holdBack: resists ? Math.round(into - stretch) : 0 })
      if (into > 0) relax = setTimeout(() => window.scrollTo({ top: start, behavior: 'smooth' }), RELAX_MS)
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(update)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    update()
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(relax)
      window.removeEventListener('scroll', onScroll)
    }
  }, [zoneRef, enabled])

  return state
}
