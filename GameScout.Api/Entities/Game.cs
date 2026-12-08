namespace GameScout.Api.Entities;

/// <summary>
/// A Steam app GameScout knows about, with its most recently fetched price.
/// </summary>
public class Game
{
    public int Id { get; set; }

    public int SteamAppId { get; set; }

    public required string Name { get; set; }

    public string? HeaderImageUrl { get; set; }

    public string? ShortDescription { get; set; }

    public bool IsFree { get; set; }

    /// <summary>Release date as Steam displays it, e.g. "Jul 17, 2020", "Q1 2027" or "To be announced".</summary>
    public string? ReleaseDate { get; set; }

    public bool IsComingSoon { get; set; }

    /// <summary>ISO 4217 code of the current price, e.g. "USD". Null when the game has no price.</summary>
    public string? Currency { get; set; }

    /// <summary>Current price in the currency's minor unit (cents). Null when the game is free or unpurchasable.</summary>
    public int? CurrentPriceCents { get; set; }

    /// <summary>Undiscounted price in minor units.</summary>
    public int? RegularPriceCents { get; set; }

    public int DiscountPercent { get; set; }

    public DateTimeOffset? PriceUpdatedAt { get; set; }

    /// <summary>When the current discount ends, if the game is on sale and Steam says.</summary>
    public DateTimeOffset? SaleEndsAt { get; set; }

    /// <summary>How many Steam bundles containing this game are currently discounted.</summary>
    public int BundleDealCount { get; set; }

    /// <summary>The discounted bundle with the biggest discount, or null when none is on sale.</summary>
    public int? BestBundleId { get; set; }

    public string? BestBundleName { get; set; }

    /// <summary>Bundle price in the game's currency, minor units.</summary>
    public int? BestBundlePriceCents { get; set; }

    /// <summary>Discount versus buying everything in the bundle separately at regular price.</summary>
    public int? BestBundleDiscountPercent { get; set; }

    public DateTimeOffset? BestBundleEndsAt { get; set; }

    /// <summary>IsThereAnyDeal game id, cached after the first lookup.</summary>
    public string? ItadGameId { get; set; }

    public DateTimeOffset? ItadSyncedAt { get; set; }

    public DateTimeOffset CreatedAt { get; set; }

    public ICollection<PriceHistory> PriceHistory { get; set; } = [];
}
