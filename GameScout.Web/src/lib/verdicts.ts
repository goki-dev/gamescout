import type { ComponentType, CSSProperties, SVGProps } from 'react'
import type { Verdict } from '../api/types'
import { CoinsIcon, CrownIcon, GemIcon, GiftIcon, SearchIcon, StarIcon } from '../components/icons'

interface VerdictInfo {
  label: string
  description: string
  /** Like item rarity in an RPG: the best deals stand out, and everything else stays quiet. */
  color: string
  Icon: ComponentType<SVGProps<SVGSVGElement>> | null
  /** A deal worth buying: its label is bright, and everything else stays quiet. */
  isDeal?: true
  /** The card glows and sheds stardust. Kept to one verdict, so it stays special. */
  glows?: true
}

export const VERDICTS: Record<Verdict, VerdictInfo> = {
  BuyNow: { label: 'Legendary drop', description: 'Its biggest discount ever', color: '#f2b632', Icon: CrownIcon, isDeal: true, glows: true },
  EpicDeal: { label: 'Epic drop', description: 'Ties its biggest discount ever', color: '#a35cf0', Icon: GemIcon, isDeal: true },
  GoodDeal: { label: 'Rare drop', description: 'Biggest discount in the past 12 months', color: '#3f8cf0', Icon: StarIcon, isDeal: true },
  Wait: { label: 'Save your gold', description: 'A bigger discount ran recently', color: '#cf5f3c', Icon: CoinsIcon },
  Free: { label: 'Free loot', description: 'Free to play', color: '#3fae7c', Icon: GiftIcon },
  NeverDiscounted: {
    label: 'Vendor price',
    description: 'Full price, and it has never been on sale',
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

/** Deals worth buying get a bright label. New verdicts set this in VERDICTS, not here. */
export function isGoodDeal(verdict: Verdict) {
  return VERDICTS[verdict].isDeal === true
}

/** Whether the card glows and sheds stardust. New verdicts set this in VERDICTS, not here. */
export function glows(verdict: Verdict) {
  return VERDICTS[verdict].glows === true
}
