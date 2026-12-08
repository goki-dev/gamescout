using GameScout.Api.DTOs;
using GameScout.Api.Entities;

namespace GameScout.Api.Interfaces;

public interface IPriceService
{
    /// <summary>Copies a Steam price onto the game. A null price means Steam isn't selling it right now.</summary>
    void ApplySteamPrice(Game game, SteamPrice? price, DateTimeOffset now);

    /// <summary>
    /// Queues a price snapshot when the price changed since <paramref name="latest"/> or that snapshot is old.
    /// The caller saves. Returns true if a snapshot was queued.
    /// </summary>
    bool RecordSnapshotIfDue(Game game, PriceHistory? latest, DateTimeOffset now);

    /// <summary>
    /// Imports Steam price history from IsThereAnyDeal when an API key is configured and the game hasn't been
    /// synced recently. The game must already be saved. Never throws, since history is a nice-to-have.
    /// </summary>
    Task BackfillHistoryAsync(Game game, CancellationToken ct);

    Task<IReadOnlyList<PricePointResponse>> GetHistoryAsync(int appId, CancellationToken ct);

    /// <summary>
    /// Updates each game's sale end date and best discounted Steam bundle. Apply the Steam price first. The
    /// caller saves. Never throws: if Steam doesn't answer, games keep their previous info.
    /// </summary>
    Task RefreshStoreOffersAsync(IReadOnlyCollection<Game> games, CancellationToken ct);
}
