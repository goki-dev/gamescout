// What the functions in /api return, plus the types built from it. Prices are in minor units (cents).

export type Verdict =
  | 'BuyNow'
  | 'NeverDiscounted'
  | 'EpicDeal'
  | 'GoodDeal'
  | 'Wait'
  | 'NotEnoughData'
  | 'Free'
  | 'Unavailable'
  | 'Checking'
  | 'Failed'

export interface Price {
  currency: string
  finalCents: number
  initialCents: number
  discountPercent: number
}

export interface BundleDeal {
  name: string
  /** Already formatted by Steam, e.g. "₱2,110.50". */
  priceText: string
  /** Versus buying everything in the bundle separately at regular price. */
  discountPercent: number
  otherDealCount: number
  url: string
  endsAt: string | null
}

/** "From `at`, the price was `priceCents`." */
export interface PricePoint {
  at: string
  priceCents: number
  currency: string
  discountPercent: number
}

export interface PriceLow {
  priceCents: number
  seenAt: string
}

/** A sale that's over. The price is its lowest. */
export interface PastSale {
  endedAt: string
  priceCents: number
  discountPercent: number
}

export interface Recommendation {
  verdict: Verdict
  reason: string
}

export interface PriceInsights {
  currency: string | null
  allTimeLow: PriceLow | null
  low12Months: PriceLow | null
  low6Months: PriceLow | null
  /** The latest sale before the current one, if any. */
  lastSale: PastSale | null
  historyStartsAt: string | null
  hasLimitedHistory: boolean
  recommendation: Recommendation
}

export interface GameSearchResult {
  appId: number
  name: string
  imageUrl: string | null
  price: Price | null
}

export interface StoreDetails {
  appId: number
  description: string
  genres: string[]
  /** Wide artwork without a logo. */
  heroImageUrl: string | null
}

export interface SteamProfile {
  name: string
  avatarUrl: string | null
}

export interface SteamWishlistItem {
  appId: number
  /** 1 is the top of the Steam wishlist; 0 means unranked. */
  priority: number
  addedAt: string
}

export interface StoreGame {
  appId: number
  name: string
  headerImageUrl: string | null
  /** Tall 2:3 artwork; null when the game has none. */
  posterImageUrl: string | null
  isFree: boolean
  /** Display text, e.g. "Jul 17, 2020" or "Q1 2027". */
  releaseDate: string | null
  isComingSoon: boolean
  price: Price | null
  /** When the current discount ends; null when not on sale or unknown. */
  saleEndsAt: string | null
  /** Best discounted Steam bundle containing this game, if any. */
  bundleDeal: BundleDeal | null
  storeUrl: string
  /** IsThereAnyDeal's id for the game; null when ITAD doesn't know it. */
  itadId: string | null
  fetchedAt: string
}

export interface GameDetails extends StoreGame {
  insights: PriceInsights
}
