namespace GameScout.Api.Interfaces;

public record ItadPricePoint(DateTimeOffset Timestamp, int PriceCents, int RegularPriceCents, int DiscountPercent, string Currency);

/// <summary>Client for IsThereAnyDeal, used to backfill historical Steam prices.</summary>
public interface IItadClient
{
    bool IsEnabled { get; }

    /// <summary>Maps a Steam app id to an ITAD game id. Null when ITAD doesn't know the game.</summary>
    Task<string?> LookupGameIdAsync(int steamAppId, CancellationToken ct);

    /// <summary>Steam price changes recorded by ITAD, oldest first.</summary>
    Task<IReadOnlyList<ItadPricePoint>> GetSteamHistoryAsync(string itadGameId, DateTimeOffset since, CancellationToken ct);
}
