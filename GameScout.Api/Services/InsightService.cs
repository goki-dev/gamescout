using GameScout.Api.DTOs;
using GameScout.Api.Entities;
using GameScout.Api.Helpers;
using GameScout.Api.Interfaces;

namespace GameScout.Api.Services;

public class InsightService(IPriceHistoryRepository history, IGameRepository games, TimeProvider time) : IInsightService
{
    public async Task<PriceInsightsResponse> GetForGameAsync(Game game, CancellationToken ct)
    {
        var entries = game.Currency is null ? [] : await history.GetForGameAsync(game.Id, game.Currency, ct);
        return Calculate(game, entries);
    }

    public PriceInsightsResponse Calculate(Game game, IEnumerable<PriceHistory> history)
    {
        // Prices in another currency (e.g. after changing Steam:CountryCode) can't be compared.
        var points = history
            .Where(h => h.Currency == game.Currency)
            .Select(h => new PricePoint(h.RecordedAt, h.PriceCents));

        return PriceInsightCalculator.Calculate(
            game.IsFree,
            game.CurrentPriceCents,
            game.DiscountPercent,
            game.Currency,
            points,
            time.GetUtcNow());
    }

    public async Task<PriceInsightsResponse> GetForAppAsync(int appId, CancellationToken ct)
    {
        var game = await games.GetBySteamAppIdAsync(appId, ct)
            ?? throw new NotFoundException($"Game {appId} isn't tracked yet. Open its details or add it to the wishlist first.");

        return await GetForGameAsync(game, ct);
    }
}
