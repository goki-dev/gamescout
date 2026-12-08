namespace GameScout.Api.Entities;

/// <summary>
/// A price observed at a point in time. Each record means "from RecordedAt, the price was PriceCents".
/// </summary>
public class PriceHistory
{
    public long Id { get; set; }

    public int GameId { get; set; }

    public Game Game { get; set; } = null!;

    public int PriceCents { get; set; }

    public int RegularPriceCents { get; set; }

    public int DiscountPercent { get; set; }

    public required string Currency { get; set; }

    public DateTimeOffset RecordedAt { get; set; }

    public PriceSource Source { get; set; }
}

public enum PriceSource
{
    /// <summary>Snapshot GameScout took from the Steam store.</summary>
    Steam,

    /// <summary>Historical Steam price imported from IsThereAnyDeal.</summary>
    IsThereAnyDeal,
}
