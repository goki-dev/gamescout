interface LoadMoreProps {
  shown: number
  total: number
  /** How many one click adds. */
  step: number
  onLoadMore: () => void
}

/**
 * End of the loaded list: a bar showing how much of the list is on screen, and a button for the next games. Nothing
 * loads until it's clicked, so prices are only fetched for games someone asked to see.
 */
export function LoadMore({ shown, total, step, onLoadMore }: LoadMoreProps) {
  const next = Math.min(step, total - shown)
  const label = next === total - shown ? (next === 1 ? 'Show the last one' : `Show the last ${next}`) : `Show ${next} more`
  const percent = Math.round((shown / total) * 100)

  return (
    <div className="mx-auto flex w-full max-w-xs flex-col items-center gap-3 pt-8 pb-4">
      <div
        role="progressbar"
        aria-label="Games shown"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={shown}
        className="h-1 w-full overflow-hidden rounded-full bg-ink-800"
      >
        <div
          className="h-full rounded-full bg-gold-400 motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-sm tabular-nums text-ink-400">
        Showing {shown} of {total}
      </p>
      <button
        type="button"
        onClick={onLoadMore}
        className="rounded-lg border border-gold-400/40 bg-gold-400/10 px-5 py-2 font-display text-sm font-semibold text-gold-300 transition-colors hover:border-gold-400/70 hover:bg-gold-400/15 hover:text-gold-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
      >
        {label}
      </button>
    </div>
  )
}
