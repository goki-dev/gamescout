import type { Reviews } from '../api/types'

const numberFormatter = new Intl.NumberFormat()

/** Steam's scores run from 1 to 9, and 5 is "Mixed". */
function toneClass(score: number) {
  if (score > 5) return 'text-sky-300'
  return score === 5 ? 'text-amber-200' : 'text-rose-300'
}

interface ReviewScoreProps {
  reviews: Reviews | null
  /** Leaves out the number of reviews, which moves to the tooltip. */
  short?: boolean
  className?: string
}

/** Steam's user review summary, e.g. "Very Positive, 90% of 411,564 reviews". Nothing when there are no reviews. */
export function ReviewScore({ reviews, short = false, className = 'text-xs' }: ReviewScoreProps) {
  if (!reviews) return null
  const { score, label, percentPositive, count } = reviews
  const total = `${numberFormatter.format(count)} ${count === 1 ? 'review' : 'reviews'}`
  // Steam doesn't rate games with only a few reviews.
  if (score === 0) return <p className={`text-ink-400 ${className}`}>{total}</p>
  return (
    <p className={`text-ink-400 ${className}`} title={short ? `${percentPositive}% of ${total} on Steam are positive` : undefined}>
      <span className={toneClass(score)}>{label}</span>
      {short ? `, ${percentPositive}%` : `, ${percentPositive}% of ${total}`}
    </p>
  )
}
