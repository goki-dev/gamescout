using GameScout.Api.DTOs;
using GameScout.Api.Entities;
using GameScout.Api.Interfaces;

namespace GameScout.Api.Helpers;

public static class GameMapper
{
    /// <summary>Copies Steam store-page fields (everything except price) onto the game.</summary>
    public static void ApplyStoreDetails(Game game, SteamAppDetails details)
    {
        game.Name = details.Name;
        game.HeaderImageUrl = details.HeaderImageUrl;
        game.ShortDescription = details.ShortDescription;
        game.IsFree = details.IsFree;
        game.ReleaseDate = details.ReleaseDate;
        game.IsComingSoon = details.IsComingSoon;
    }

    /// <summary>
    /// Stores the sale end date and the best discounted bundle. Apply the Steam price first: the end date is
    /// only kept while the game is actually discounted.
    /// </summary>
    public static void ApplyStoreOffers(Game game, SteamStoreOffers offers)
    {
        game.SaleEndsAt = game.DiscountPercent > 0 ? offers.SaleEndsAt : null;

        var best = offers.BundleDeals.Count > 0 ? offers.BundleDeals[0] : null;
        game.BundleDealCount = offers.BundleDeals.Count;
        game.BestBundleId = best?.BundleId;
        game.BestBundleName = best?.Name;
        game.BestBundlePriceCents = best?.FinalCents;
        game.BestBundleDiscountPercent = best?.DiscountPercent;
        game.BestBundleEndsAt = best?.EndsAt;
    }

    public static BundleDealResponse? ToBundleDeal(Game game) =>
        game is { BestBundleId: int id, BestBundleName: { } name, BestBundlePriceCents: int price, BestBundleDiscountPercent: int discount }
        && game.Currency is not null
            ? new BundleDealResponse(name, price, game.Currency, discount, game.BundleDealCount - 1, StoreLinks.SteamBundlePage(id), game.BestBundleEndsAt)
            : null;

    public static PriceResponse? ToPrice(Game game) =>
        game.CurrentPriceCents is int final && game.Currency is not null
            ? new PriceResponse(game.Currency, final, game.RegularPriceCents ?? final, game.DiscountPercent)
            : null;

    public static GameDetailsResponse ToDetails(Game game, bool isOnWishlist, PriceInsightsResponse insights) =>
        new(
            AppId: game.SteamAppId,
            Name: game.Name,
            HeaderImageUrl: game.HeaderImageUrl,
            ShortDescription: game.ShortDescription,
            IsFree: game.IsFree,
            ReleaseDate: game.ReleaseDate,
            IsComingSoon: game.IsComingSoon,
            Price: ToPrice(game),
            PriceUpdatedAt: game.PriceUpdatedAt,
            SaleEndsAt: game.DiscountPercent > 0 ? game.SaleEndsAt : null,
            BundleDeal: ToBundleDeal(game),
            StoreUrl: StoreLinks.SteamStorePage(game.SteamAppId),
            IsOnWishlist: isOnWishlist,
            Insights: insights);

    public static PricePointResponse ToPricePoint(PriceHistory entry) =>
        new(entry.RecordedAt, entry.PriceCents, entry.RegularPriceCents, entry.DiscountPercent, entry.Currency, entry.Source.ToString());
}
