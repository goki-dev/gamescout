import type { Verdict } from '../api/types'
import { rarityStyle } from '../lib/rarity'
import { Tooltip } from './Tooltip'

const LABELS: Record<Verdict, { label: string; tooltip: string }> = {
  BuyNow: {
    label: 'Legendary drop',
    tooltip: 'Lowest price ever!',
  },
  NeverDiscounted: {
    label: 'Vendor price',
    tooltip: 'Full price, and it has never been cheaper',
  },
  GoodDeal: {
    label: 'Rare drop',
    tooltip: 'Cheapest in the past 12 months',
  },
  Wait: {
    label: 'Save your gold',
    tooltip: "It's been cheaper recently",
  },
  NotEnoughData: {
    label: 'Scouting…',
    tooltip: 'Under 30 days of price history',
  },
  Free: {
    label: 'Free loot',
    tooltip: 'Free',
  },
  Unavailable: {
    label: 'Off the shelves',
    tooltip: 'No Steam price found',
  },
  Checking: {
    label: 'Checking…',
    tooltip: 'Loading price history',
  },
  Failed: {
    label: 'No verdict',
    tooltip: 'Price history didn\'t load',
  },
}

interface VerdictBadgeProps {
  verdict: Verdict
  /** Extra detail shown under the tooltip's first line, for layouts that don't show the reason elsewhere. */
  reason?: string
  size?: 'sm' | 'lg'
}

export function VerdictBadge({ verdict, reason, size = 'sm' }: VerdictBadgeProps) {
  const { label, tooltip } = LABELS[verdict]
  return (
    <Tooltip
      content={
        <>
          <span className="font-semibold">{tooltip}</span>
          {reason && <span className="mt-0.5 block text-ink-300">{reason}</span>}
        </>
      }
    >
      <span
        className={`text-rarity cursor-help whitespace-nowrap font-display font-bold ${size === 'lg' ? 'text-xl' : 'text-sm'} ${
          verdict === 'Checking' ? 'animate-pulse' : ''
        }`}
        style={rarityStyle(verdict)}
      >
        {label}
      </span>
    </Tooltip>
  )
}
