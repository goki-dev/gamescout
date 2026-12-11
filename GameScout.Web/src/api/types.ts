// Mirrors the DTOs in GameScout.Api/DTOs. All prices are in minor units (cents).

export type Verdict =
  | 'BuyNow'
  | 'NeverDiscounted'
  | 'GoodDeal'
  | 'Wait'
  | 'NotEnoughData'
  | 'Free'
  | 'Unavailable'

export interface Price {
  currency: string
  finalCents: number
  initialCents: number
  discountPercent: number
}

export interface BundleDeal {
  name: string
  priceCents: number
  currency: string
  /** Versus buying everything in the bundle separately at regular price. */
  discountPercent: number
  otherDealCount: number
  url: string
  endsAt: string | null
}

export interface PriceLow {
  priceCents: number
  seenAt: string
}

export interface PriceInsights {
  currency: string | null
  allTimeLow: PriceLow | null
  low12Months: PriceLow | null
  low6Months: PriceLow | null
  historyStartsAt: string | null
  hasLimitedHistory: boolean
  recommendation: { verdict: Verdict; reason: string }
}

export interface GameSearchResult {
  appId: number
  name: string
  imageUrl: string | null
  price: Price | null
  isOnWishlist: boolean
  storeUrl: string
}

export interface GameDetails {
  appId: number
  name: string
  headerImageUrl: string | null
  shortDescription: string | null
  isFree: boolean
  /** As Steam displays it, e.g. "Jul 17, 2020" or "Q1 2027". */
  releaseDate: string | null
  isComingSoon: boolean
  price: Price | null
  priceUpdatedAt: string | null
  /** When the current discount ends; null when not on sale or Steam doesn't say. */
  saleEndsAt: string | null
  /** Best discounted Steam bundle containing this game, if any. */
  bundleDeal: BundleDeal | null
  storeUrl: string
  isOnWishlist: boolean
  insights: PriceInsights
}

export interface WishlistItem {
  position: number
  addedAt: string
  game: GameDetails
}

export interface RefreshResult {
  gamesRefreshed: number
  snapshotsRecorded: number
  refreshedAt: string
}
