namespace GameScout.Api.Entities;

public class WishlistItem
{
    public int Id { get; set; }

    public int GameId { get; set; }

    public Game Game { get; set; } = null!;

    /// <summary>Zero-based display order.</summary>
    public int Position { get; set; }

    public DateTimeOffset AddedAt { get; set; }
}
