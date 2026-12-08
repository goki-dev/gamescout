namespace GameScout.Api.Interfaces;

public record SteamPrice(string Currency, int InitialCents, int FinalCents, int DiscountPercent);

public record SteamSearchItem(int AppId, string Name, string? ImageUrl, SteamPrice? Price);

public record SteamAppDetails(
    int AppId,
    string Name,
    string Type,
    bool IsFree,
    string? HeaderImageUrl,
    string? ShortDescription,
    string? ReleaseDate,
    bool IsComingSoon,
    SteamPrice? Price);

/// <summary>A Steam bundle containing the app that's currently cheaper than buying its items separately.</summary>
/// <param name="EndsAt">When the first of the bundle's sale discounts runs out, if Steam says.</param>
public record SteamBundleDeal(int BundleId, string Name, int FinalCents, int DiscountPercent, DateTimeOffset? EndsAt);

/// <summary>Sale details from Steam's store API that appdetails doesn't provide.</summary>
/// <param name="SaleEndsAt">When the app's own discount ends; null when it isn't discounted or Steam doesn't say.</param>
/// <param name="BundleDeals">Discounted bundles containing the app, best discount first.</param>
public record SteamStoreOffers(DateTimeOffset? SaleEndsAt, IReadOnlyList<SteamBundleDeal> BundleDeals);

/// <summary>Client for Steam's public (unauthenticated) store endpoints.</summary>
public interface ISteamStoreClient
{
    Task<IReadOnlyList<SteamSearchItem>> SearchAsync(string term, CancellationToken ct);

    /// <summary>Returns null when Steam has no store page for the app.</summary>
    Task<SteamAppDetails?> GetAppDetailsAsync(int appId, CancellationToken ct);

    /// <summary>Current prices for many apps at once. Apps without a price (free, unreleased) map to null.</summary>
    Task<IReadOnlyDictionary<int, SteamPrice?>> GetPricesAsync(IReadOnlyCollection<int> appIds, CancellationToken ct);

    /// <summary>
    /// Sale end dates and discounted bundles for each app. Apps missing from the result weren't answered.
    /// </summary>
    Task<IReadOnlyDictionary<int, SteamStoreOffers>> GetStoreOffersAsync(IReadOnlyCollection<int> appIds, CancellationToken ct);
}
