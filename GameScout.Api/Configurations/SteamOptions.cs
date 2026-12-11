namespace GameScout.Api.Configurations;

public class SteamOptions
{
    public const string SectionName = "Steam";

    public string StoreBaseUrl { get; set; } = "https://store.steampowered.com";

    /// <summary>Steam Web API host, used for IStoreBrowseService (bundle deals). No key needed.</summary>
    public string WebApiBaseUrl { get; set; } = "https://api.steampowered.com";

    /// <summary>Two-letter store region. Decides the currency of every price GameScout shows.</summary>
    public string CountryCode { get; set; } = "ph";

    public string Language { get; set; } = "english";
}
