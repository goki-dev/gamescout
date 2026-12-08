using GameScout.Api.DTOs;
using GameScout.Api.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace GameScout.Api.Controllers;

[ApiController]
[Route("api/insights")]
public class InsightController(IInsightService insights) : ControllerBase
{
    /// <summary>All-time, 12-month and 6-month lows plus a buy recommendation for a tracked game.</summary>
    [HttpGet("{appId:int:min(1)}")]
    public Task<PriceInsightsResponse> Get(int appId, CancellationToken ct) =>
        insights.GetForAppAsync(appId, ct);
}
