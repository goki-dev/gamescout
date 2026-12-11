using GameScout.Api.Entities;

namespace GameScout.Api.Interfaces;

public interface IPriceHistoryRepository
{
    /// <summary>History for one game in one currency, oldest first.</summary>
    Task<List<PriceHistory>> GetForGameAsync(int gameId, string currency, CancellationToken ct);

    /// <summary>History for several games in one query, grouped by game id.</summary>
    Task<Dictionary<int, List<PriceHistory>>> GetForGamesAsync(IReadOnlyCollection<int> gameIds, CancellationToken ct);

    Task<PriceHistory?> GetLatestAsync(int gameId, PriceSource source, CancellationToken ct);

    /// <summary>When each point from <paramref name="source"/> was recorded, limited to one currency unless it's null.</summary>
    Task<HashSet<DateTimeOffset>> GetRecordedTimesAsync(int gameId, PriceSource source, string? currency, CancellationToken ct);

    void Add(PriceHistory entry);

    void AddRange(IEnumerable<PriceHistory> entries);

    Task SaveChangesAsync(CancellationToken ct);
}
