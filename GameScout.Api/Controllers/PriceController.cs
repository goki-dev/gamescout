using GameScout.Api.DTOs;
using GameScout.Api.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace GameScout.Api.Controllers;

[ApiController]
[Route("api/prices")]
public class PriceController(IPriceService prices) : ControllerBase
{
    /// <summary>Recorded price history for a tracked game, oldest first.</summary>
    [HttpGet("{appId:int:min(1)}/history")]
    public Task<IReadOnlyList<PricePointResponse>> GetHistory(int appId, CancellationToken ct) =>
        prices.GetHistoryAsync(appId, ct);
}
