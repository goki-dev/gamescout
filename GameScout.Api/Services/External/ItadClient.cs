using System.Globalization;
using System.Text.Json;
using GameScout.Api.Configurations;
using GameScout.Api.Helpers;
using GameScout.Api.Interfaces;
using Microsoft.Extensions.Options;

namespace GameScout.Api.Services.External;

/// <summary>
/// IsThereAnyDeal API v2 client (https://docs.isthereanydeal.com). Only Steam prices are requested, in the
/// same region as <see cref="SteamOptions.CountryCode"/>, so they line up with GameScout's own snapshots.
/// </summary>
public class ItadClient(
    HttpClient http,
    IOptions<ItadOptions> itadOptions,
    IOptions<SteamOptions> steamOptions,
    ILogger<ItadClient> logger) : IItadClient
{
    private readonly ItadOptions _options = itadOptions.Value;
    private readonly string _country = steamOptions.Value.CountryCode.ToUpperInvariant();

    public bool IsEnabled => _options.IsEnabled;

    public async Task<string?> LookupGameIdAsync(int steamAppId, CancellationToken ct)
    {
        using var doc = await GetJsonAsync($"games/lookup/v1?key={Key}&appid={steamAppId}", ct);
        if (doc is null
            || !doc.RootElement.TryGetProperty("found", out var found) || found.ValueKind != JsonValueKind.True
            || !doc.RootElement.TryGetProperty("game", out var game))
        {
            return null;
        }

        return game.GetStringOrNull("id");
    }

    public async Task<IReadOnlyList<ItadPricePoint>> GetSteamHistoryAsync(string itadGameId, DateTimeOffset since, CancellationToken ct)
    {
        var sinceParam = Uri.EscapeDataString(since.UtcDateTime.ToString("yyyy-MM-ddTHH:mm:ssZ", CultureInfo.InvariantCulture));
        var url = $"games/history/v2?key={Key}&id={Uri.EscapeDataString(itadGameId)}&country={_country}&shops={_options.SteamShopId}&since={sinceParam}";

        using var doc = await GetJsonAsync(url, ct);
        if (doc is null || doc.RootElement.ValueKind != JsonValueKind.Array)
        {
            return [];
        }

        var points = new List<ItadPricePoint>();
        foreach (var entry in doc.RootElement.EnumerateArray())
        {
            if (!DateTimeOffset.TryParse(entry.GetStringOrNull("timestamp"), CultureInfo.InvariantCulture, DateTimeStyles.None, out var timestamp)
                || !entry.TryGetProperty("deal", out var deal)
                || deal.ValueKind != JsonValueKind.Object // null when there's no price for that moment
                || !deal.TryGetProperty("price", out var price)
                || price.GetDecimalOrNull("amount") is not decimal amount)
            {
                continue;
            }

            var regularAmount = deal.TryGetProperty("regular", out var regular) ? regular.GetDecimalOrNull("amount") ?? amount : amount;

            // Steam's convention is value × 100 for every currency, so convert from "amount" rather than
            // trusting ITAD's amountInt (which follows each currency's real minor unit).
            points.Add(new ItadPricePoint(
                timestamp.ToUniversalTime(),
                (int)Math.Round(amount * 100),
                (int)Math.Round(regularAmount * 100),
                deal.GetInt32OrDefault("cut"),
                price.GetStringOrNull("currency") ?? "USD"));
        }

        return points.OrderBy(p => p.Timestamp).ToList();
    }

    private string Key => Uri.EscapeDataString(_options.ApiKey ?? "");

    private async Task<JsonDocument?> GetJsonAsync(string relativeUrl, CancellationToken ct)
    {
        using var response = await http.GetAsync(relativeUrl, ct);
        if (!response.IsSuccessStatusCode)
        {
            // Don't log the URL: it carries the API key.
            logger.LogWarning("IsThereAnyDeal returned {Status} for {Endpoint}", (int)response.StatusCode, relativeUrl.Split('?')[0]);
            return null;
        }

        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        return await JsonDocument.ParseAsync(stream, cancellationToken: ct);
    }
}
