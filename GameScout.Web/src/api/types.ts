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

/** Steam's user review summary. */
export interface Reviews {
  /** 1 (worst) to 9 (best), where 5 is mixed; 0 when there are too few reviews for a rating. */
  score: number
  /** e.g. "Very Positive". */
  label: string
  percentPositive: number
  count: number
}

/** "From `at`, the price was `priceCents`." */
export interface PricePoint {
  at: string
  priceCents: number
  currency: string
  discountPercent: number
}

/** A game's best deal in some window: its biggest discount, and the price it sold for then. */
export interface PriceLow {
  priceCents: number
  discountPercent: number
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
  /** When a bigger discount than the current one last ended. Null when not on sale, or at its biggest discount ever. */
  biggerDiscountEndedAt: string | null
  /** When the game was last at least this discounted before the current sale. Null when it never was, or not on sale. */
  asDeepEndedAt: string | null
  /** The latest sale before the current one, if any. */
  lastSale: PastSale | null
  historyStartsAt: string | null
  hasLimitedHistory: boolean
  recommendation: Recommendation
}

/** A game that's free to keep for a while, on Steam or Epic. */
export interface Giveaway {
  id: string
  store: 'steam' | 'epic' | 'gog'
  /** Steam's app id; null for Epic. */
  appId: number | null
  name: string
  imageUrl: string | null
  url: string
  /** What it usually costs, already formatted by the store, e.g. "₱1,099.00". */
  regularPriceText: string | null
  /** Null when it's free now. */
  startsAt: string | null
  endsAt: string | null
  /** Epic hides some games until their day comes. */
  isMystery: boolean
  reviews: Reviews | null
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

/** One other store's current price for a game, from ITAD. */
export interface StoreDeal {
  /** GOG, Epic Games Store, Green Man Gaming or Fanatical. */
  store: string
  priceCents: number
  regularCents: number
  currency: string
  discountPercent: number
  endsAt: string | null
  /** What the copy runs on, e.g. ["Steam"] for a Steam key; empty for DRM-free. */
  drm: string[]
  /** ITAD's link to the store's page; null when there's none. */
  url: string | null
}

export interface StoreGame {
  appId: number
  name: string
  headerImageUrl: string | null
  /** Tall 2:3 artwork; null when the game has none. */
  posterImageUrl: string | null
  /** Wide artwork without a logo. */
  heroImageUrl: string | null
  isFree: boolean
  /** Display text, e.g. "Jul 17, 2020" or "Q1 2027". */
  releaseDate: string | null
  isComingSoon: boolean
  /** Null when the game has no reviews. */
  reviews: Reviews | null
  price: Price | null
  /** When the current discount ends; null when not on sale or unknown. */
  saleEndsAt: string | null
  /** Best discounted Steam bundle containing this game, if any. */
  bundleDeal: BundleDeal | null
  storeUrl: string
  /** IsThereAnyDeal's id for the game; null when ITAD doesn't know it. */
  itadId: string | null
  /** Steam's most-voted tags, most votes first. Missing in prices saved before tags were added. */
  tagIds?: number[]
  /** Other stores' current prices, Steam's currency first. Missing in prices saved before stores were added. */
  storeDeals?: StoreDeal[]
  fetchedAt: string
}

export interface GameDetails extends StoreGame {
  insights: PriceInsights
}

/** A game on Microsoft's "Coming to Game Pass" or "Leaving soon" list. */
export interface GamePassGame {
  /** Microsoft's store ID, such as 9NBFGKQLMV33. Not a Steam app ID. */
  id: string
  name: string
  imageUrl: string | null
  url: string
  /** The game's release date, which isn't always the day it joins Game Pass. */
  releaseDate: string | null
}

export interface GamePassChanges {
  /** The store the lists come from, such as US. */
  market: string
  coming: GamePassGame[]
  leaving: GamePassGame[]
  /** Every game in PC Game Pass, for matching wishlist games by name. */
  catalog: Pick<GamePassGame, 'id' | 'name' | 'url'>[]
}

/** A game suggested for a Steam tag. Prices come from Steam; there's no verdict, so no ITAD request. */
export interface SuggestedGame {
  appId: number
  name: string
  imageUrl: string | null
  url: string
  reviews: Reviews | null
  releaseDate: string | null
  isComingSoon: boolean
  isFree: boolean
  /** Steam's price text in the visitor's currency, e.g. "₱1,559.35". */
  priceText: string | null
  discountPercent: number
}

export interface TagSuggestions {
  tagId: number
  tagName: string
  games: SuggestedGame[]
}
