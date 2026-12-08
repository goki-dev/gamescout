using GameScout.Api.DTOs;

namespace GameScout.Api.Interfaces;

public interface IWishlistService
{
    Task<IReadOnlyList<WishlistItemResponse>> GetAsync(CancellationToken ct);

    Task<WishlistItemResponse> AddAsync(int appId, CancellationToken ct);

    Task RemoveAsync(int appId, CancellationToken ct);

    /// <summary>Sets the display order. <paramref name="appIds"/> must list every wishlist game exactly once.</summary>
    Task<IReadOnlyList<WishlistItemResponse>> ReorderAsync(IReadOnlyList<int> appIds, CancellationToken ct);

    /// <summary>Re-fetches current prices for every wishlist game from Steam.</summary>
    Task<RefreshResultResponse> RefreshPricesAsync(CancellationToken ct);
}
