namespace GameScout.Api.Configurations;

public class PriceRefreshOptions
{
    public const string SectionName = "PriceRefresh";

    public bool Enabled { get; set; } = true;

    /// <summary>How often wishlist prices are re-fetched from Steam in the background.</summary>
    public double IntervalHours { get; set; } = 6;

    /// <summary>
    /// An unchanged price is still recorded once this much time has passed since the last snapshot,
    /// so history shows the game was tracked during that period.
    /// </summary>
    public double SnapshotMinIntervalHours { get; set; } = 20;
}
