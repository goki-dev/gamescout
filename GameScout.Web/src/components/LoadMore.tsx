import { useEffect, useRef } from 'react'

interface LoadMoreProps {
  shown: number
  total: number
  onLoadMore: () => void
}

/** Sits below the list and loads the next games when scrolled into view. The button also works by keyboard. */
export function LoadMore({ shown, total, onLoadMore }: LoadMoreProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Watching again after each page also fills tall screens, where this stays in view.
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && onLoadMore(), { rootMargin: '200px' })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [shown, onLoadMore])

  return (
    <div ref={ref} className="flex items-center justify-center gap-3 py-4 text-sm text-slate-500">
      <span>
        Showing {shown} of {total}
      </span>
      <button type="button" onClick={onLoadMore} className="font-medium text-slate-300 underline hover:text-slate-100">
        Show more
      </button>
    </div>
  )
}
