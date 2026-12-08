using GameScout.Api.DTOs;
using GameScout.Api.Entities;

namespace GameScout.Api.Interfaces;

public interface IGameService
{
    Task<IReadOnlyList<GameSearchResponse>> SearchAsync(string query, CancellationToken ct);

    /// <summary>Fetches the latest store data from Steam, saves it, and returns details with insights.</summary>
    Task<GameDetailsResponse> GetDetailsAsync(int appId, CancellationToken ct);

    /// <summary>Creates or refreshes the stored game from Steam and records a price snapshot if due.</summary>
    Task<Game> SyncFromSteamAsync(int appId, CancellationToken ct);
}
