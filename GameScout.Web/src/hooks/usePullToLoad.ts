import { useEffect, useRef, useState } from 'react'

/** How far past the bottom to scroll before loading: about six mouse-wheel notches. */
const WHEEL_THRESHOLD = 600
/** How far to drag up past the bottom on a touch screen. */
const TOUCH_THRESHOLD = 220
/** A pull that stops this long springs back. Long enough to read the footer's text. */
const RELAX_MS = 1200

/** How far the list slides up at a full pull, in pixels. */
const MAX_STRETCH = 140

/** How far the list slides up for a pull from 0 to 1: fast at first, then slower and slower, like stretching. */
export function stretchOf(pull: number): number {
  return Math.round(MAX_STRETCH * (1 - (1 - pull) ** 2.5))
}

function atBottom() {
  const page = document.scrollingElement ?? document.documentElement
  return window.innerHeight + window.scrollY >= page.scrollHeight - 2
}

/**
 * Rubber-band loading: at the bottom of the page, scrolling or dragging further builds up a pull, and only a pull
 * past the threshold calls `onLoad`. Returns how far the pull has got, from 0 to 1, for the footer to show.
 */
export function usePullToLoad(enabled: boolean, onLoad: () => void): number {
  const [pull, setPull] = useState(0)
  const onLoadRef = useRef(onLoad)
  useEffect(() => {
    onLoadRef.current = onLoad
  })

  useEffect(() => {
    if (!enabled) return
    let distance = 0
    let relax: ReturnType<typeof setTimeout> | undefined
    let touchStart: number | null = null

    const show = (value: number, threshold: number) => setPull(Math.min(value / threshold, 1))
    const reset = () => {
      distance = 0
      setPull(0)
    }
    const fire = () => {
      reset()
      onLoadRef.current()
    }

    function onWheel(event: WheelEvent) {
      if (event.deltaY <= 0 || !atBottom()) {
        if (event.deltaY < 0) reset()
        return
      }
      // Some mice report lines or pages instead of pixels.
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1
      distance += event.deltaY * scale
      clearTimeout(relax)
      if (distance >= WHEEL_THRESHOLD) return fire()
      show(distance, WHEEL_THRESHOLD)
      relax = setTimeout(reset, RELAX_MS)
    }
    function onTouchStart(event: TouchEvent) {
      touchStart = atBottom() ? event.touches[0].clientY : null
    }
    function onTouchMove(event: TouchEvent) {
      if (touchStart === null) return
      distance = Math.max(0, touchStart - event.touches[0].clientY)
      show(distance, TOUCH_THRESHOLD)
    }
    function onTouchEnd() {
      if (touchStart === null) return
      touchStart = null
      if (distance >= TOUCH_THRESHOLD) fire()
      else reset()
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd)
    window.addEventListener('touchcancel', onTouchEnd)
    return () => {
      clearTimeout(relax)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [enabled])

  return pull
}
