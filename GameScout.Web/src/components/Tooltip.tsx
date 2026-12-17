import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const GAP = 8
/** Roughly half the tooltip's max width; closer than this to a screen edge, anchor to the trigger's edge instead. */
const EDGE_ZONE = 140

interface TooltipProps {
  content: ReactNode
  children: ReactNode
  /**
   * Make the wrapper itself focusable. Turn off when the child is already focusable (a link or button);
   * focus events bubble, so the tooltip still shows when the child gets keyboard focus.
   */
  focusable?: boolean
  /** Layout and shape of the wrapper. */
  className?: string
}

/**
 * Instant, theme-matching tooltip on hover or keyboard focus. Rendered in a portal with fixed positioning so
 * containers with overflow-hidden (like the compact list) can't clip it.
 */
export function Tooltip({ content, children, focusable = true, className = 'inline-flex rounded-full' }: TooltipProps) {
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const triggerRef = useRef<HTMLSpanElement>(null)
  const id = useId()

  const show = () => setAnchor(triggerRef.current?.getBoundingClientRect() ?? null)
  const hide = () => setAnchor(null)

  // The position is a snapshot, so hide rather than drift when the page scrolls or resizes.
  useEffect(() => {
    if (!anchor) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
      window.removeEventListener('keydown', onKey)
    }
  }, [anchor])

  return (
    <>
      <span
        ref={triggerRef}
        tabIndex={focusable ? 0 : undefined}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        aria-describedby={anchor ? id : undefined}
        className={`focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-300 ${className}`}
      >
        {children}
      </span>
      {anchor && createPortal(<TooltipBubble id={id} anchor={anchor} content={content} />, document.body)}
    </>
  )
}

function TooltipBubble({ id, anchor, content }: { id: string; anchor: DOMRect; content: ReactNode }) {
  const center = anchor.left + anchor.width / 2
  const below = anchor.top < 80
  const nearLeft = center < EDGE_ZONE
  const nearRight = center > window.innerWidth - EDGE_ZONE

  const left = nearLeft ? anchor.left : nearRight ? anchor.right : center
  const translateX = nearLeft ? '0' : nearRight ? '-100%' : '-50%'
  const top = below ? anchor.bottom + GAP : anchor.top - GAP
  const translateY = below ? '0' : '-100%'

  return (
    <div
      id={id}
      role="tooltip"
      style={{ position: 'fixed', left, top, transform: `translate(${translateX}, ${translateY})` }}
      className="pointer-events-none z-50 w-max max-w-64 rounded-md border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-xs leading-snug text-ink-100 shadow-lg shadow-black/40"
    >
      {content}
    </div>
  )
}
