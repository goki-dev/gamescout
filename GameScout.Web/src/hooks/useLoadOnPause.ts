import { type RefObject, useEffect } from 'react'

/** Long enough that scrolling straight past doesn't load anything, short enough not to feel stuck. */
const PAUSE_MS = 700

/** Ignores skeletons that only peek in at the bottom of the screen. */
const VIEWPORT = { rootMargin: '0px 0px -150px 0px' }

/**
 * Loads the next games once the list's skeletons have stayed on screen for a moment. `listState` must change
 * whenever the skeletons do, so the new ones are watched. Off when `enabled` is false.
 */
export function useLoadOnPause(listRef: RefObject<HTMLElement | null>, listState: string, onLoad: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return
    const skeletons = listRef.current?.querySelectorAll('[data-skeleton]') ?? []
    if (skeletons.length === 0) return

    const visible = new Set<Element>()
    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visible.add(target)
        else visible.delete(target)
      }
      if (visible.size === 0) {
        clearTimeout(timer)
        timer = undefined
      } else {
        timer ??= setTimeout(onLoad, PAUSE_MS)
      }
    }, VIEWPORT)
    skeletons.forEach((skeleton) => observer.observe(skeleton))

    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [listRef, listState, onLoad, enabled])
}
