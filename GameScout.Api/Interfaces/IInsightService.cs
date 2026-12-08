using GameScout.Api.DTOs;
using GameScout.Api.Entities;

namespace GameScout.Api.Interfaces;

public interface IInsightService
{
    /// <summary>Loads the game's history and calculates insights.</summary>
    Task<PriceInsightsResponse> GetForGameAsync(Game game, CancellationToken ct);

    /// <summary>Calculates insights from history the caller already loaded.</summary>
    PriceInsightsResponse Calculate(Game game, IEnumerable<PriceHistory> history);

    /// <summary>Insights for a game GameScout already tracks. Throws NotFoundException otherwise.</summary>
    Task<PriceInsightsResponse> GetForAppAsync(int appId, CancellationToken ct);
}
