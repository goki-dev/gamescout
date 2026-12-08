using System.ComponentModel.DataAnnotations;

namespace GameScout.Api.DTOs;

public record WishlistRequest([Range(1, int.MaxValue)] int AppId);

public record ReorderWishlistRequest([Required, MinLength(1)] IReadOnlyList<int> AppIds);

public record WishlistItemResponse(int Position, DateTimeOffset AddedAt, GameDetailsResponse Game);

public record RefreshResultResponse(int GamesRefreshed, int SnapshotsRecorded, DateTimeOffset RefreshedAt);
