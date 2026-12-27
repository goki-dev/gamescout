import { usePullToLoad } from '../hooks/usePullToLoad'

interface PullToLoadProps {
  shown: number
  total: number
  /** How many one load adds. */
  step: number
  onLoadMore: () => void
}

/**
 * End of the list for rubber-band loading: keep scrolling past the bottom and this stretches down while a gold bar
 * fills; once full, the next games load. The button does the same for keyboard and screen reader users.
 */
export function PullToLoad({ shown, total, step, onLoadMore }: PullToLoadProps) {
  const pull = usePullToLoad(true, onLoadMore)
  const next = Math.min(step, total - shown)
  const isPulling = pull > 0

  return (
    <div
      className="mx-auto flex w-full max-w-xs flex-col items-center gap-2.5 pt-8 pb-16 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
      // Resistance: the footer moves less the further it's pulled.
      style={{ transform: `translateY(${Math.round(Math.sqrt(pull) * 28)}px)` }}
    >
      <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-ink-800">
        <div
          className={`h-full rounded-full bg-gold-400 ${isPulling ? '' : 'motion-safe:transition-[width] motion-safe:duration-300'}`}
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
