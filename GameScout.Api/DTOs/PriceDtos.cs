namespace GameScout.Api.DTOs;

public record PricePointResponse(
    DateTimeOffset RecordedAt,
    int PriceCents,
    int RegularPriceCents,
    int DiscountPercent,
    string Currency,
    string Source);

/// <summary>The lowest price within a period, and when it was seen.</summary>
public record PriceLowResponse(int PriceCents, DateTimeOffset SeenAt);

public enum Verdict
{
    /// <summary>On sale, at or below the all-time low.</summary>
    BuyNow,

    /// <summary>At full price, and it has never sold for less. There's no sale to wait for yet.</summary>
    NeverDiscounted,

    /// <summary>The best price in the last 12 months, but not the all-time low.</summary>
    GoodDeal,

    /// <summary>It has been cheaper recently.</summary>
    Wait,

    /// <summary>Not enough history to judge.</summary>
    NotEnoughData,

    Free,

    Unavailable,
}

public record RecommendationResponse(Verdict Verdict, string Reason);

public record PriceInsightsResponse(
    string? Currency,
    PriceLowResponse? AllTimeLow,
    PriceLowResponse? Low12Months,
    PriceLowResponse? Low6Months,
    DateTimeOffset? HistoryStartsAt,
    bool HasLimitedHistory,
    RecommendationResponse Recommendation);
