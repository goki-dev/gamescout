namespace GameScout.Api.Configurations;

/// <summary>
/// IsThereAnyDeal settings. Optional: without an API key GameScout relies on its own price snapshots.
/// Get a free key at https://isthereanydeal.com/apps/my/ and store it with user-secrets, never in appsettings.
/// </summary>
public class ItadOptions
{
    public const string SectionName = "IsThereAnyDeal";

    public string BaseUrl { get; set; } = "https://api.isthereanydeal.com";

    public string? ApiKey { get; set; }

    /// <summary>ITAD's shop id for Steam.</summary>
    public int SteamShopId { get; set; } = 61;

    public bool IsEnabled => !string.IsNullOrWhiteSpace(ApiKey);
}
