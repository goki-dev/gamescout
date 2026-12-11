using GameScout.Api.DTOs;
using GameScout.Api.Entities;
using GameScout.Api.Helpers;
using GameScout.Api.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GameScout.Api.Services;

public class WishlistService(
    IWishlistRepository wishlist,
    IPriceHistoryRepository history,
    IGameService games,
    IPriceService prices,
    IInsightService insights,
    ISteamStoreClient steam,
    TimeProvider time,
    ILogger<WishlistService> logger) : IWishlistService
{
    public async Task<IReadOnlyList<WishlistItemResponse>> GetAsync(CancellationToken ct)
    {
        var items = await wishlist.GetAllAsync(ct);
        var histories = await history.GetForGamesAsync(items.Select(i => i.GameId).ToList(), ct);

        return items
            .Select(item => ToResponse(item, insights.Calculate(item.Game, histories.GetValueOrDefault(item.GameId) ?? [])))
            .ToList();
    }

    public async Task<WishlistItemResponse> AddAsync(int appId, CancellationToken ct)
    {
        if (await wishlist.GetBySteamAppIdAsync(appId, ct) is not null)
        {
            throw new ConflictException("This game is already on your wishlist.");
        }

        var game = await games.SyncFromSteamAsync(appId, ct);
        await prices.BackfillHistoryAsync(game, ct);

        var item = new WishlistItem
        {
            GameId = game.Id,
            Game = game,
            Position = await wishlist.GetNextPositionAsync(ct),
            AddedAt = time.GetUtcNow(),
        };
        wishlist.Add(item);
        try
        {
            await wishlist.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            // A second add of the same game (e.g. a double click) got past the check above at the same moment.
            wishlist.Detach(item);
            throw new ConflictException("This game is already on your wishlist.");
        }

        return ToResponse(item, await insights.GetForGameAsync(game, ct));
    }

    public async Task RemoveAsync(int appId, CancellationToken ct)
    {
        var item = await wishlist.GetBySteamAppIdAsync(appId, ct)
            ?? throw new NotFoundException("This game isn't on your wishlist.");

        // The game and its price history are kept, so re-adding it later doesn't lose history.
        wishlist.Remove(item);
        await wishlist.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<WishlistItemResponse>> ReorderAsync(IReadOnlyList<int> appIds, CancellationToken ct)
    {
        var items = await wishlist.GetAllAsync(ct);
        var byAppId = items.ToDictionary(i => i.Game.SteamAppId);

        if (appIds.Count != items.Count || appIds.Distinct().Count() != appIds.Count || !appIds.All(byAppId.ContainsKey))
        {
            throw new BadRequestException("The new order must list every wishlist game exactly once.");
        }

        for (var i = 0; i < appIds.Count; i++)
        {
            byAppId[appIds[i]].Position = i;
        }

        await wishlist.SaveChangesAsync(ct);
        return await GetAsync(ct);
    }

    public async Task<RefreshResultResponse> RefreshPricesAsync(CancellationToken ct)
    {
        var items = await wishlist.GetAllAsync(ct);
        var now = time.GetUtcNow();
        if (items.Count == 0)
        {
            return new RefreshResultResponse(0, 0, now);
        }

        var latestPrices = await steam.GetPricesAsync(items.Select(i => i.Game.SteamAppId).ToList(), ct);
        var histories = await history.GetForGamesAsync(items.Select(i => i.GameId).ToList(), ct);

        int refreshed = 0, snapshots = 0;
        foreach (var item in items)
        {
            if (!latestPrices.TryGetValue(item.Game.SteamAppId, out var price))
            {
                logger.LogWarning("Steam returned no data for {Game} ({AppId}); keeping the old price", item.Game.Name, item.Game.SteamAppId);
                continue;
            }

            prices.ApplySteamPrice(item.Game, price, now);
            refreshed++;

            var latestSnapshot = histories.GetValueOrDefault(item.GameId)?.LastOrDefault(h => h.Source == PriceSource.Steam);
            if (prices.RecordSnapshotIfDue(item.Game, latestSnapshot, now))
            {
                snapshots++;
            }
        }

        await prices.RefreshStoreOffersAsync(items.Select(i => i.Game).ToList(), ct);
        await wishlist.SaveChangesAsync(ct);

        await RefreshStoreDetailsAsync(items.Select(i => i.Game).Where(g => g.ReleaseDate is null || g.IsComingSoon), ct);

        foreach (var item in items)
        {
            await prices.BackfillHistoryAsync(item.Game, ct);
        }

        logger.LogInformation("Refreshed {Refreshed}/{Total} wishlist prices, recorded {Snapshots} snapshots", refreshed, items.Count, snapshots);
        return new RefreshResultResponse(refreshed, snapshots, now);
    }

    /// <summary>
    /// The batch price call doesn't include store-page fields, so games added before a field existed (or
    /// unreleased games whose date keeps changing) are re-read one at a time. Failures are skipped.
    /// </summary>
    private async Task RefreshStoreDetailsAsync(IEnumerable<Game> games, CancellationToken ct)
    {
        var updated = false;
        foreach (var game in games)
        {
            try
            {
                if (await steam.GetAppDetailsAsync(game.SteamAppId, ct) is { } details)
                {
                    GameMapper.ApplyStoreDetails(game, details);
                    updated = true;
                }
            }
            catch (ExternalServiceException ex)
            {
                logger.LogWarning(ex, "Couldn't refresh store details for {AppId}", game.SteamAppId);
            }
        }

        if (updated)
        {
            await wishlist.SaveChangesAsync(ct);
        }
    }

    private static WishlistItemResponse ToResponse(WishlistItem item, PriceInsightsResponse gameInsights) =>
        new(item.Position, item.AddedAt, GameMapper.ToDetails(item.Game, isOnWishlist: true, gameInsights));
}
