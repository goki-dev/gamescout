namespace GameScout.Api.DTOs;

/// <summary>A price in the currency's minor unit (cents).</summary>
public record PriceResponse(string Currency, int FinalCents, int InitialCents, int DiscountPercent);

/// <summary>The best discounted Steam bundle containing the game, plus how many other bundles are on sale.</summary>
public record BundleDealResponse(
    string Name,
    int PriceCents,
    string Currency,
    int DiscountPercent,
    int OtherDealCount,
    string Url,
    DateTimeOffset? EndsAt);

public record GameSearchResponse(
    int AppId,
    string Name,
    string? ImageUrl,
    PriceResponse? Price,
    bool IsOnWishlist,
    string StoreUrl);

public record GameDetailsResponse(
    int AppId,
    string Name,
    string? HeaderImageUrl,
    string? ShortDescription,
    bool IsFree,
    string? ReleaseDate,
    bool IsComingSoon,
    PriceResponse? Price,
    DateTimeOffset? PriceUpdatedAt,
    /// <summary>When the current discount ends; null when not on sale or Steam doesn't say.</summary>
    DateTimeOffset? SaleEndsAt,
    BundleDealResponse? BundleDeal,
    string StoreUrl,
    bool IsOnWishlist,
    PriceInsightsResponse Insights);
