interface LoadMoreProps {
  shown: number
  total: number
  onLoadMore: () => void
}

/** Progress below the list. Scrolling loads more by itself; the button is for keyboard and screen reader users. */
export function LoadMore({ shown, total, onLoadMore }: LoadMoreProps) {
  return (
    <div className="flex items-center justify-center gap-3 py-4 text-sm text-ink-500">
      <span>
        Showing {shown} of {total}
      </span>
      <button type="button" onClick={onLoadMore} className="font-medium text-ink-300 underline hover:text-ink-100">
        Show more
      </button>
    </div>
  )
}
