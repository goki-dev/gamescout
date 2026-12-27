interface PullToLoadProps {
  shown: number
  total: number
  /** How many one load adds. */
  step: number
  /** Whether the visitor is scrolling past the end of the list (usePullToLoad). */
  isPulling: boolean
  onLoadMore: () => void
}

/** End of the list for rubber-band loading: what happens next, and a button for keyboard and screen reader users. */
export function PullToLoad({ shown, total, step, isPulling, onLoadMore }: PullToLoadProps) {
  const next = Math.min(step, total - shown)
  return (
    <div className="mx-auto flex w-full max-w-xs flex-col items-center gap-2.5 pt-8 pb-16">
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
