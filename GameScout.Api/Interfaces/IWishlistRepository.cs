using GameScout.Api.Entities;

namespace GameScout.Api.Interfaces;

public interface IWishlistRepository
{
    /// <summary>All items with their game, in display order.</summary>
    Task<List<WishlistItem>> GetAllAsync(CancellationToken ct);

    Task<WishlistItem?> GetBySteamAppIdAsync(int appId, CancellationToken ct);

    Task<HashSet<int>> GetSteamAppIdsAsync(CancellationToken ct);

    Task<int> GetNextPositionAsync(CancellationToken ct);

    void Add(WishlistItem item);

    /// <summary>Stops tracking an item whose insert failed, so the next save doesn't retry it.</summary>
    void Detach(WishlistItem item);

    void Remove(WishlistItem item);

    Task SaveChangesAsync(CancellationToken ct);
}
