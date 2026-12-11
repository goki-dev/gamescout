using GameScout.Api.Data;
using GameScout.Api.Entities;
using GameScout.Api.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GameScout.Api.Repositories;

public class WishlistRepository(AppDbContext db) : IWishlistRepository
{
    public Task<List<WishlistItem>> GetAllAsync(CancellationToken ct) =>
        db.WishlistItems
            .Include(w => w.Game)
            .OrderBy(w => w.Position)
            .ThenBy(w => w.AddedAt)
            .ToListAsync(ct);

    public Task<WishlistItem?> GetBySteamAppIdAsync(int appId, CancellationToken ct) =>
        db.WishlistItems
            .Include(w => w.Game)
            .FirstOrDefaultAsync(w => w.Game.SteamAppId == appId, ct);

    public async Task<HashSet<int>> GetSteamAppIdsAsync(CancellationToken ct) =>
        (await db.WishlistItems.Select(w => w.Game.SteamAppId).ToListAsync(ct)).ToHashSet();

    public async Task<int> GetNextPositionAsync(CancellationToken ct) =>
        (await db.WishlistItems.MaxAsync(w => (int?)w.Position, ct) ?? -1) + 1;

    public void Add(WishlistItem item) => db.WishlistItems.Add(item);

    public void Detach(WishlistItem item) => db.Entry(item).State = EntityState.Detached;

    public void Remove(WishlistItem item) => db.WishlistItems.Remove(item);

    public Task SaveChangesAsync(CancellationToken ct) => db.SaveChangesAsync(ct);
}
