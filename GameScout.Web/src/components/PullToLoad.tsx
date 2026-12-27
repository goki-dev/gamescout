interface PullToLoadProps {
  shown: number
  total: number
  /** How many one load adds. */
  step: number
  /** How far the visitor has pulled past the bottom, from 0 to 1 (usePullToLoad). */
  pull: number
  onLoadMore: () => void
}

/**
 * End of the list for rubber-band loading: a gold bar that fills as the visitor scrolls past the bottom, and what
 * happens next. The button does the same for keyboard and screen reader users.
 */
export function PullToLoad({ shown, total, step, pull, onLoadMore }: PullToLoadProps) {
  const next = Math.min(step, total - shown)
  const isPulling = pull > 0

  return (
    <div className="mx-auto flex w-full max-w-xs flex-col items-center gap-2.5 pt-8 pb-16">
      <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-ink-800">
        <div
          className={`h-full rounded-full bg-gold-400 ${isPulling ? 'motion-safe:transition-[width] motion-safe:duration-150' : 'motion-safe:transition-[width] motion-safe:duration-500'}`}
          style={{ width: `${pull * 100}%` }}
        />
      </div>
      <p className="text-sm text-ink-400" aria-live="polite">
        {isPulling ? `Keep scrolling to show ${next} more` : `Showing ${shown} of ${total}. Scroll down for ${next} more`}
      </p>
      <button
        type="button"
        onClick={onLoadMore}
        className="text-xs font-medium text-ink-500 underline-offset-2 hover:text-ink-300 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
      >
        Show {next} more
      </button>
    </div>
  )
}
