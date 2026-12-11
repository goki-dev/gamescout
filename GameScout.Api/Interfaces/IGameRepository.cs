using GameScout.Api.Entities;

namespace GameScout.Api.Interfaces;

public interface IGameRepository
{
    Task<Game?> GetBySteamAppIdAsync(int appId, CancellationToken ct);

    void Add(Game game);

    /// <summary>Stops tracking a game whose insert failed, so the next save doesn't retry it.</summary>
    void Detach(Game game);

    Task SaveChangesAsync(CancellationToken ct);
}
