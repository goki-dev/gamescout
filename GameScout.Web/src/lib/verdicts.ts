import type { ComponentType, CSSProperties, SVGProps } from 'react'
import type { Verdict } from '../api/types'
import { CoinsIcon, CrownIcon, GemIcon, GiftIcon, SearchIcon, StarIcon } from '../components/icons'

interface VerdictInfo {
  label: string
  description: string
  /** Like item rarity in an RPG: the best deals stand out, and everything else stays quiet. */
  color: string
  Icon: ComponentType<SVGProps<SVGSVGElement>> | null
}

export const VERDICTS: Record<Verdict, VerdictInfo> = {
  BuyNow: { label: 'Legendary drop', description: 'New record low, at least 50% off', color: '#f2b632', Icon: CrownIcon },
  EpicDeal: { label: 'Epic drop', description: 'On sale at its lowest price ever', color: '#a35cf0', Icon: GemIcon },
  GoodDeal: { label: 'Rare drop', description: 'Cheapest in the past 12 months', color: '#3f8cf0', Icon: StarIcon },
  Wait: { label: 'Save your gold', description: "It's been cheaper recently", color: '#cf5f3c', Icon: CoinsIcon },
  Free: { label: 'Free loot', description: 'Free to play', color: '#3fae7c', Icon: GiftIcon },
  NeverDiscounted: {
    label: 'Vendor price',
    description: 'Full price, and it has never been cheaper',
    color: '#c9a57a',
    Icon: null,
  },
  NotEnoughData: { label: 'Scouting…', description: 'Under 30 days of price history', color: '#1fa79a', Icon: SearchIcon },
  Unavailable: { label: 'Off the shelves', description: 'No Steam price found', color: '#3f4d7c', Icon: null },
  Checking: { label: 'Checking…', description: 'Loading price history', color: '#3f4d7c', Icon: null },
  Failed: { label: 'No verdict', description: "Price history didn't load", color: '#b4475f', Icon: null },
}

/** Sets --rarity, which the loot-* and verdict-* styles in index.css use. */
export function rarityStyle(verdict: Verdict) {
  return { '--rarity': VERDICTS[verdict].color } as CSSProperties
}

/** Deals worth buying get a stronger label. Only Legendary drops glow, to keep them special. */
export function isGoodDeal(verdict: Verdict) {
  return verdict === 'BuyNow' || verdict === 'EpicDeal' || verdict === 'GoodDeal'
}
