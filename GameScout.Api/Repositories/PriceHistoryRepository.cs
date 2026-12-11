using GameScout.Api.Data;
using GameScout.Api.Entities;
using GameScout.Api.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GameScout.Api.Repositories;

public class PriceHistoryRepository(AppDbContext db) : IPriceHistoryRepository
{
    public Task<List<PriceHistory>> GetForGameAsync(int gameId, string currency, CancellationToken ct) =>
        db.PriceHistory
            .AsNoTracking()
            .Where(p => p.GameId == gameId && p.Currency == currency)
            .OrderBy(p => p.RecordedAt)
            .ToListAsync(ct);

    public async Task<Dictionary<int, List<PriceHistory>>> GetForGamesAsync(IReadOnlyCollection<int> gameIds, CancellationToken ct)
    {
        var rows = await db.PriceHistory
            .AsNoTracking()
            .Where(p => gameIds.Contains(p.GameId))
            .OrderBy(p => p.RecordedAt)
            .ToListAsync(ct);

        return rows.GroupBy(p => p.GameId).ToDictionary(g => g.Key, g => g.ToList());
    }

    public Task<PriceHistory?> GetLatestAsync(int gameId, PriceSource source, CancellationToken ct) =>
        db.PriceHistory
            .AsNoTracking()
            .Where(p => p.GameId == gameId && p.Source == source)
            .OrderByDescending(p => p.RecordedAt)
            .FirstOrDefaultAsync(ct);

    public async Task<HashSet<DateTimeOffset>> GetRecordedTimesAsync(int gameId, PriceSource source, string? currency, CancellationToken ct) =>
        (await db.PriceHistory
            .Where(p => p.GameId == gameId && p.Source == source && (currency == null || p.Currency == currency))
            .Select(p => p.RecordedAt)
            .ToListAsync(ct)).ToHashSet();

    public void Add(PriceHistory entry) => db.PriceHistory.Add(entry);

    public void AddRange(IEnumerable<PriceHistory> entries) => db.PriceHistory.AddRange(entries);

    public Task SaveChangesAsync(CancellationToken ct) => db.SaveChangesAsync(ct);
}
