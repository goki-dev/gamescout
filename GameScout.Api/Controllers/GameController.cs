using GameScout.Api.DTOs;
using GameScout.Api.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace GameScout.Api.Controllers;

[ApiController]
[Route("api/games")]
public class GameController(IGameService games) : ControllerBase
{
    /// <summary>Searches the Steam store by name.</summary>
    [HttpGet("search")]
    public Task<IReadOnlyList<GameSearchResponse>> Search([FromQuery] string? q, CancellationToken ct) =>
        games.SearchAsync(q ?? "", ct);

    /// <summary>Current store data, price and price insights for a Steam app.</summary>
    [HttpGet("{appId:int:min(1)}")]
    public Task<GameDetailsResponse> GetDetails(int appId, CancellationToken ct) =>
        games.GetDetailsAsync(appId, ct);
}
