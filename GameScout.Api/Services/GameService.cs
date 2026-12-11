using GameScout.Api.DTOs;
using GameScout.Api.Entities;
using GameScout.Api.Helpers;
using GameScout.Api.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GameScout.Api.Services;

public class GameService(
    ISteamStoreClient steam,
    IGameRepository games,
    IWishlistRepository wishlist,
    IPriceHistoryRepository history,
    IPriceService prices,
    IInsightService insights,
    TimeProvider time) : IGameService
{
    public const int MinQueryLength = 2;

    public async Task<IReadOnlyList<GameSearchResponse>> SearchAsync(string query, CancellationToken ct)
    {
        query = query.Trim();
        if (query.Length < MinQueryLength)
        {
            return [];
        }

        var results = await steam.SearchAsync(query, ct);
        var onWishlist = await wishlist.GetSteamAppIdsAsync(ct);

        return results
            .Select(r => new GameSearchResponse(
                AppId: r.AppId,
                Name: r.Name,
                ImageUrl: r.ImageUrl,
                Price: r.Price is { } p ? new PriceResponse(p.Currency, p.FinalCents, p.InitialCents, p.DiscountPercent) : null,
                IsOnWishlist: onWishlist.Contains(r.AppId),
                StoreUrl: StoreLinks.SteamStorePage(r.AppId)))
            .ToList();
    }

    public async Task<GameDetailsResponse> GetDetailsAsync(int appId, CancellationToken ct)
    {
        var game = await SyncFromSteamAsync(appId, ct);
        await prices.BackfillHistoryAsync(game, ct);

        var gameInsights = await insights.GetForGameAsync(game, ct);
        var isOnWishlist = (await wishlist.GetSteamAppIdsAsync(ct)).Contains(appId);

        return GameMapper.ToDetails(game, isOnWishlist, gameInsights);
    }

    public async Task<Game> SyncFromSteamAsync(int appId, CancellationToken ct)
    {
        var details = await steam.GetAppDetailsAsync(appId, ct)
            ?? throw new NotFoundException($"Steam has no store page for app {appId}.");

        var now = time.GetUtcNow();
        var game = await games.GetBySteamAppIdAsync(appId, ct) ?? await CreateAsync(appId, details.Name, now, ct);

        GameMapper.ApplyStoreDetails(game, details);
        prices.ApplySteamPrice(game, details.Price, now);
        await prices.RefreshStoreOffersAsync([game], ct);
        await games.SaveChangesAsync(ct);

        var latest = await history.GetLatestAsync(game.Id, PriceSource.Steam, ct);
        if (prices.RecordSnapshotIfDue(game, latest, now))
        {
            await games.SaveChangesAsync(ct);
        }

        return game;
    }

    /// <summary>
    /// Inserts a new game right away, so it has an id and a clash with a concurrent request shows up here.
    /// If another request created the same game first, that row is used instead of failing with a 500.
    /// </summary>
    private async Task<Game> CreateAsync(int appId, string name, DateTimeOffset now, CancellationToken ct)
    {
        var game = new Game { SteamAppId = appId, Name = name, CreatedAt = now };
        games.Add(game);
        try
        {
            await games.SaveChangesAsync(ct);
            return game;
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            games.Detach(game);
            return await games.GetBySteamAppIdAsync(appId, ct)
                ?? throw new InvalidOperationException($"Game {appId} clashed with an existing row that can't be found.", ex);
        }
    }
}
