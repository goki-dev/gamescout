namespace GameScout.Api.Helpers;

public static class StoreLinks
{
    public static string SteamStorePage(int appId) => $"https://store.steampowered.com/app/{appId}/";

    public static string SteamBundlePage(int bundleId) => $"https://store.steampowered.com/bundle/{bundleId}/";
}
