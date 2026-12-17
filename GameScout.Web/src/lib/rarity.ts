import type { CSSProperties } from 'react'
import type { Verdict } from '../api/types'

/** Colors each verdict like item rarity in an RPG. The best deals stand out, and everything else stays quiet. */
const RARITY: Record<Verdict, string> = {
  BuyNow: '#f2b632',
  GoodDeal: '#a35cf0',
  Free: '#3fae7c',
  NeverDiscounted: '#8aa0c0',
  Wait: '#6f6682',
  NotEnoughData: '#5d5570',
  Unavailable: '#453a5c',
  Checking: '#453a5c',
  Failed: '#b4475f',
}

/** Sets --rarity, which the loot-* styles and text-rarity in index.css use. */
export function rarityStyle(verdict: Verdict) {
  return { '--rarity': RARITY[verdict] } as CSSProperties
}

/** Only deals worth buying glow. */
export function isGlowing(verdict: Verdict) {
  return verdict === 'BuyNow' || verdict === 'GoodDeal'
}
