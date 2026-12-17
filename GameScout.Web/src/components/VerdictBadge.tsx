import type { Verdict } from '../api/types'
import { Tooltip } from './Tooltip'

const styles: Record<Verdict, { label: string; tooltip: string; className: string }> = {
  BuyNow: {
    label: 'Legendary drop',
    tooltip: 'Lowest price ever!',
    className: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30',
  },
  NeverDiscounted: {
    label: 'Vendor price',
    tooltip: 'Full price, and it has never been cheaper',
    className: 'bg-indigo-500/15 text-indigo-300 ring-indigo-400/30',
  },
  GoodDeal: {
    label: 'Rare drop',
    tooltip: 'Cheapest in the past 12 months',
    className: 'bg-lime-500/15 text-lime-300 ring-lime-400/30',
  },
  Wait: {
    label: 'Save your gold',
    tooltip: "It's been cheaper recently",
    className: 'bg-amber-500/15 text-amber-300 ring-amber-400/30',
  },
  NotEnoughData: {
    label: 'Scouting…',
    tooltip: 'Under 30 days of price history',
    className: 'bg-slate-500/15 text-slate-300 ring-slate-400/30',
  },
  Free: {
    label: 'Free loot',
    tooltip: 'Free',
    className: 'bg-sky-500/15 text-sky-300 ring-sky-400/30',
  },
  Unavailable: {
    label: 'Off the shelves',
    tooltip: 'No Steam price found',
    className: 'bg-slate-500/15 text-slate-400 ring-slate-400/20',
  },
  Checking: {
    label: 'Checking…',
    tooltip: 'Loading price history',
    className: 'animate-pulse bg-slate-500/15 text-slate-400 ring-slate-400/20',
  },
  Failed: {
    label: 'No verdict',
    tooltip: 'Price history didn\'t load',
    className: 'bg-rose-500/15 text-rose-300 ring-rose-400/30',
  },
}

interface VerdictBadgeProps {
  verdict: Verdict
  /** Extra detail shown under the tooltip's first line, for layouts that don't show the reason elsewhere. */
  reason?: string
}

export function VerdictBadge({ verdict, reason }: VerdictBadgeProps) {
  const { label, tooltip, className } = styles[verdict]
  return (
    <Tooltip
      content={
        <>
          <span className="font-semibold">{tooltip}</span>
          {reason && <span className="mt-0.5 block text-slate-300">{reason}</span>}
        </>
      }
    >
      <span
        className={`inline-flex cursor-help items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${className}`}
      >
        {label}
      </span>
    </Tooltip>
  )
}
