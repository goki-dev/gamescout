import type { ComponentType, CSSProperties, SVGProps } from 'react'
import type { Verdict } from '../api/types'
import { CoinsIcon, CrownIcon, GemIcon, GiftIcon, SearchIcon } from '../components/icons'

interface VerdictInfo {
  label: string
  tooltip: string
  /** Like item rarity in an RPG: the best deals stand out, and everything else stays quiet. */
  color: string
  Icon: ComponentType<SVGProps<SVGSVGElement>> | null
}

export const VERDICTS: Record<Verdict, VerdictInfo> = {
  BuyNow: { label: 'Legendary drop', tooltip: 'Lowest price ever!', color: '#f2b632', Icon: CrownIcon },
  GoodDeal: { label: 'Rare drop', tooltip: 'Cheapest in the past 12 months', color: '#a35cf0', Icon: GemIcon },
  Wait: { label: 'Save your gold', tooltip: "It's been cheaper recently", color: '#6f6682', Icon: CoinsIcon },
  Free: { label: 'Free loot', tooltip: 'Free', color: '#3fae7c', Icon: GiftIcon },
  NeverDiscounted: {
    label: 'Vendor price',
    tooltip: 'Full price, and it has never been cheaper',
    color: '#8aa0c0',
    Icon: null,
  },
  NotEnoughData: { label: 'Scouting…', tooltip: 'Under 30 days of price history', color: '#5d5570', Icon: SearchIcon },
  Unavailable: { label: 'Off the shelves', tooltip: 'No Steam price found', color: '#453a5c', Icon: null },
  Checking: { label: 'Checking…', tooltip: 'Loading price history', color: '#453a5c', Icon: null },
  Failed: { label: 'No verdict', tooltip: "Price history didn't load", color: '#b4475f', Icon: null },
}

/** Sets --rarity, which the loot-* and verdict-* styles in index.css use. */
export function rarityStyle(verdict: Verdict) {
  return { '--rarity': VERDICTS[verdict].color } as CSSProperties
}

/** Only deals worth buying glow and get a bright banner. */
export function isGoodDeal(verdict: Verdict) {
  return verdict === 'BuyNow' || verdict === 'GoodDeal'
}
