using GameScout.Api.Configurations;
using GameScout.Api.DTOs;
using GameScout.Api.Entities;
using GameScout.Api.Helpers;
using GameScout.Api.Interfaces;
using Microsoft.Extensions.Options;

namespace GameScout.Api.Services;

public class PriceService(
    IPriceHistoryRepository history,
    IGameRepository games,
    IItadClient itad,
    ISteamStoreClient steam,
    IOptions<PriceRefreshOptions> refreshOptions,
    TimeProvider time,
    ILogger<PriceService> logger) : IPriceService
{
    /// <summary>ITAD history only changes when a sale starts or ends, so re-syncing more often is wasted calls.</summary>
    private static readonly TimeSpan ItadResyncInterval = TimeSpan.FromHours(12);

    /// <summary>Steam launched its store in 2003, so this covers everything ITAD has.</summary>
    private static readonly DateTimeOffset ItadFullHistoryStart = new(2003, 1, 1, 0, 0, 0, TimeSpan.Zero);

    private readonly PriceRefreshOptions _refresh = refreshOptions.Value;

    public void ApplySteamPrice(Game game, SteamPrice? price, DateTimeOffset now)
    {
        game.PriceUpdatedAt = now;

        if (price is null)
        {
            // Keep Currency so existing history still lines up if the game comes back on sale.
            game.CurrentPriceCents = null;
            game.RegularPriceCents = null;
            game.DiscountPercent = 0;
            game.SaleEndsAt = null;
            return;
        }

        game.Currency = price.Currency;
        game.CurrentPriceCents = price.FinalCents;
        game.RegularPriceCents = price.InitialCents;
        game.DiscountPercent = price.DiscountPercent;
        if (price.DiscountPercent == 0)
        {
            game.SaleEndsAt = null;
        }
    }

    public bool RecordSnapshotIfDue(Game game, PriceHistory? latest, DateTimeOffset now)
    {
        if (game.CurrentPriceCents is not int price || game.Currency is null)
        {
            return false;
        }

        var regular = game.RegularPriceCents ?? price;
        var changed = latest is null
            || latest.PriceCents != price
            || latest.RegularPriceCents != regular
            || latest.Currency != game.Currency;
        var stale = latest is null || now - latest.RecordedAt >= TimeSpan.FromHours(_refresh.SnapshotMinIntervalHours);

        if (!changed && !stale)
        {
            return false;
        }

        history.Add(new PriceHistory
        {
            Game = game,
            PriceCents = price,
            RegularPriceCents = regular,
            DiscountPercent = game.DiscountPercent,
            Currency = game.Currency,
            RecordedAt = now,
            Source = PriceSource.Steam,
        });
        return true;
    }

    public async Task BackfillHistoryAsync(Game game, CancellationToken ct)
    {
        var now = time.GetUtcNow();
        if (!itad.IsEnabled || (game.ItadSyncedAt is { } synced && now - synced < ItadResyncInterval))
        {
            return;
        }

        try
        {
            game.ItadGameId ??= await itad.LookupGameIdAsync(game.SteamAppId, ct);

            if (game.ItadGameId is not null)
            {
                var known = await history.GetRecordedTimesAsync(game.Id, PriceSource.IsThereAnyDeal, game.Currency, ct);

                // Overlap by a day so a price change right at the last sync isn't missed; duplicates are skipped below.
                // With no ITAD points in this currency yet (e.g. after changing Steam:CountryCode), fetch everything again.
                var since = known.Count > 0 && game.ItadSyncedAt is { } lastSync ? lastSync.AddDays(-1) : ItadFullHistoryStart;
                var points = await itad.GetSteamHistoryAsync(game.ItadGameId, since, ct);

                var added = points
                    .Where(p => known.Add(p.Timestamp))
                    .Select(p => new PriceHistory
                    {
                        GameId = game.Id,
                        PriceCents = p.PriceCents,
                        RegularPriceCents = p.RegularPriceCents,
                        DiscountPercent = p.DiscountPercent,
                        Currency = p.Currency,
                        RecordedAt = p.Timestamp,
                        Source = PriceSource.IsThereAnyDeal,
                    })
                    .ToList();

                history.AddRange(added);
                logger.LogInformation("Imported {Count} IsThereAnyDeal price points for {Game} ({AppId})", added.Count, game.Name, game.SteamAppId);
            }

            // Also stamped when ITAD doesn't know the game, so it isn't looked up on every request.
            game.ItadSyncedAt = now;
            await games.SaveChangesAsync(ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "IsThereAnyDeal history import failed for {AppId}", game.SteamAppId);
        }
    }

    public async Task RefreshStoreOffersAsync(IReadOnlyCollection<Game> games, CancellationToken ct)
    {
        if (games.Count == 0)
        {
            return;
        }

        try
        {
            var offers = await steam.GetStoreOffersAsync(games.Select(g => g.SteamAppId).ToList(), ct);
            foreach (var game in games)
            {
                if (offers.TryGetValue(game.SteamAppId, out var gameOffers))
                {
                    GameMapper.ApplyStoreOffers(game, gameOffers);
                }
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Couldn't load Steam sale details for {Count} games", games.Count);
        }
    }

    public async Task<IReadOnlyList<PricePointResponse>> GetHistoryAsync(int appId, CancellationToken ct)
    {
        var game = await games.GetBySteamAppIdAsync(appId, ct)
            ?? throw new NotFoundException($"Game {appId} isn't tracked yet. Open its details or add it to the wishlist first.");

        if (game.Currency is null)
        {
            return [];
        }

        var entries = await history.GetForGameAsync(game.Id, game.Currency, ct);
        return entries.Select(GameMapper.ToPricePoint).ToList();
    }
}
