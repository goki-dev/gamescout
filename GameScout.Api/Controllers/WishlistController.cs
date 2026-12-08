using GameScout.Api.DTOs;
using GameScout.Api.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace GameScout.Api.Controllers;

[ApiController]
[Route("api/wishlist")]
public class WishlistController(IWishlistService wishlist) : ControllerBase
{
    /// <summary>Wishlist games in display order, with prices and insights.</summary>
    [HttpGet]
    public Task<IReadOnlyList<WishlistItemResponse>> Get(CancellationToken ct) => wishlist.GetAsync(ct);

    [HttpPost]
    public async Task<ActionResult<WishlistItemResponse>> Add(WishlistRequest request, CancellationToken ct)
    {
        var item = await wishlist.AddAsync(request.AppId, ct);
        return Created($"/api/games/{item.Game.AppId}", item);
    }

    [HttpDelete("{appId:int:min(1)}")]
    public async Task<IActionResult> Remove(int appId, CancellationToken ct)
    {
        await wishlist.RemoveAsync(appId, ct);
        return NoContent();
    }

    /// <summary>Saves a new display order. The body must list every wishlist app id exactly once.</summary>
    [HttpPut("order")]
    public Task<IReadOnlyList<WishlistItemResponse>> Reorder(ReorderWishlistRequest request, CancellationToken ct) =>
        wishlist.ReorderAsync(request.AppIds, ct);

    /// <summary>Re-fetches current prices from Steam for every wishlist game.</summary>
    [HttpPost("refresh")]
    public Task<RefreshResultResponse> Refresh(CancellationToken ct) => wishlist.RefreshPricesAsync(ct);
}
