using System.Net;
using System.Text.Json;
using GameScout.Api.Configurations;
using GameScout.Api.Helpers;
using GameScout.Api.Interfaces;
using Microsoft.Extensions.Options;

namespace GameScout.Api.Services.External;

/// <summary>
/// Reads Steam's undocumented-but-public store API. Responses are parsed loosely with JsonDocument because
/// their shape varies (e.g. "data" is an empty array instead of an object when an app has no price).
/// </summary>
public class SteamStoreClient(HttpClient http, IOptions<SteamOptions> options, ILogger<SteamStoreClient> logger) : ISteamStoreClient
{
    /// <summary>Steam accepts many app ids per appdetails call only with filters=price_overview.</summary>
    private const int PriceBatchSize = 100;

    /// <summary>Kept small so the input_json query string stays well under URL length limits.</summary>
    private const int BundleBatchSize = 50;

    private readonly SteamOptions _options = options.Value;

    public async Task<IReadOnlyList<SteamSearchItem>> SearchAsync(string term, CancellationToken ct)
    {
        var url = $"api/storesearch/?term={Uri.EscapeDataString(term)}&l={_options.Language}&cc={_options.CountryCode}";
        using var doc = await GetJsonAsync(url, ct);

        if (doc is null || !doc.RootElement.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array)
        {
            return [];
        }

        var results = new List<SteamSearchItem>();
        foreach (var item in items.EnumerateArray())
        {
            if (item.GetStringOrNull("type") != "app" || !item.TryGetProperty("id", out var idEl) || !idEl.TryGetInt32(out var id))
            {
                continue;
            }

            SteamPrice? price = null;
            if (item.TryGetProperty("price", out var p) && p.ValueKind == JsonValueKind.Object)
            {
                var initial = p.GetInt32OrDefault("initial");
                var final = p.GetInt32OrDefault("final");
                price = new SteamPrice(p.GetStringOrNull("currency") ?? "USD", initial, final, DiscountPercent(initial, final));
            }

            results.Add(new SteamSearchItem(id, item.GetStringOrNull("name") ?? $"App {id}", item.GetStringOrNull("tiny_image"), price));
        }

        return results;
    }

    public async Task<SteamAppDetails?> GetAppDetailsAsync(int appId, CancellationToken ct)
    {
        var url = $"api/appdetails?appids={appId}&cc={_options.CountryCode}&l={_options.Language}";
        using var doc = await GetJsonAsync(url, ct);

        if (doc is null
            || !doc.RootElement.TryGetProperty(appId.ToString(), out var entry)
            || !entry.TryGetProperty("success", out var success) || success.ValueKind != JsonValueKind.True
            || !entry.TryGetProperty("data", out var data) || data.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        // "release_date": { "coming_soon": false, "date": "Jul 17, 2020" }. The date is free text, e.g. "Q1 2027".
        data.TryGetProperty("release_date", out var release);
        var releaseDate = release.GetStringOrNull("date");

        return new SteamAppDetails(
            AppId: appId,
            Name: data.GetStringOrNull("name") ?? $"App {appId}",
            Type: data.GetStringOrNull("type") ?? "unknown",
            IsFree: data.TryGetProperty("is_free", out var free) && free.ValueKind == JsonValueKind.True,
            HeaderImageUrl: data.GetStringOrNull("header_image"),
            ShortDescription: data.GetStringOrNull("short_description"),
            ReleaseDate: string.IsNullOrWhiteSpace(releaseDate) ? null : releaseDate.Trim(),
            IsComingSoon: release.ValueKind == JsonValueKind.Object
                && release.TryGetProperty("coming_soon", out var soon) && soon.ValueKind == JsonValueKind.True,
            Price: ParsePriceOverview(data));
    }

    public async Task<IReadOnlyDictionary<int, SteamPrice?>> GetPricesAsync(IReadOnlyCollection<int> appIds, CancellationToken ct)
    {
        var prices = new Dictionary<int, SteamPrice?>();

        foreach (var batch in appIds.Distinct().Chunk(PriceBatchSize))
        {
            var url = $"api/appdetails?appids={string.Join(',', batch)}&cc={_options.CountryCode}&filters=price_overview";
            using var doc = await GetJsonAsync(url, ct);
            if (doc is null)
            {
                continue;
            }

            foreach (var appId in batch)
            {
                if (!doc.RootElement.TryGetProperty(appId.ToString(), out var entry)
                    || !entry.TryGetProperty("success", out var success) || success.ValueKind != JsonValueKind.True)
                {
                    continue; // Unknown to Steam; leave out so callers keep the old price.
                }

                prices[appId] = entry.TryGetProperty("data", out var data) ? ParsePriceOverview(data) : null;
            }
        }

        return prices;
    }

    public async Task<IReadOnlyDictionary<int, SteamStoreOffers>> GetStoreOffersAsync(
        IReadOnlyCollection<int> appIds, CancellationToken ct)
    {
        var offers = new Dictionary<int, SteamStoreOffers>();

        foreach (var batch in appIds.Distinct().Chunk(BundleBatchSize))
        {
            // IStoreBrowseService is Steam's official store API (the one the store page itself uses). Unlike
            // appdetails it lists every purchase option, bundles included, with their current discount.
            var input = JsonSerializer.Serialize(new
            {
                ids = batch.Select(id => new { appid = id }),
                context = new { language = _options.Language, country_code = _options.CountryCode.ToUpperInvariant() },
                data_request = new { include_all_purchase_options = true },
            });
            var url = $"{_options.WebApiBaseUrl.TrimEnd('/')}/IStoreBrowseService/GetItems/v1/?input_json={Uri.EscapeDataString(input)}";

            using var doc = await GetJsonAsync(url, ct);
            if (doc is null
                || !doc.RootElement.TryGetProperty("response", out var response)
                || !response.TryGetProperty("store_items", out var items)
                || items.ValueKind != JsonValueKind.Array)
            {
                continue;
            }

            foreach (var item in items.EnumerateArray())
            {
                var appId = item.GetInt32OrDefault("appid");
                if (appId == 0)
                {
                    continue;
                }

                var appDeals = new List<SteamBundleDeal>();
                if (item.TryGetProperty("purchase_options", out var options) && options.ValueKind == JsonValueKind.Array)
                {
                    foreach (var option in options.EnumerateArray())
                    {
                        var bundleId = option.GetInt32OrDefault("bundleid");
                        var discount = option.GetInt32OrDefault("discount_pct");
                        // Prices come back as strings, e.g. "final_price_in_cents": "4948".
                        if (bundleId == 0 || discount <= 0
                            || !int.TryParse(option.GetStringOrNull("final_price_in_cents"), out var finalCents))
                        {
                            continue;
                        }

                        appDeals.Add(new SteamBundleDeal(
                            bundleId,
                            option.GetStringOrNull("purchase_option_name") ?? "Bundle",
                            finalCents,
                            discount,
                            EarliestDiscountEnd(option)));
                    }
                }

                // best_purchase_option is the package the store page's main "Add to Cart" sells.
                DateTimeOffset? saleEndsAt = null;
                if (item.TryGetProperty("best_purchase_option", out var best) && best.GetInt32OrDefault("discount_pct") > 0)
                {
                    saleEndsAt = EarliestDiscountEnd(best);
                }

                offers[appId] = new SteamStoreOffers(saleEndsAt, appDeals.OrderByDescending(d => d.DiscountPercent).ToList());
            }
        }

        return offers;
    }

    /// <summary>
    /// "active_discounts": [{ "discount_end_date": 1797530400, ... }] (Unix seconds). A bundle can stack several
    /// discounts; the price goes up as soon as the first one ends, so report the earliest.
    /// </summary>
    private static DateTimeOffset? EarliestDiscountEnd(JsonElement option)
    {
        if (!option.TryGetProperty("active_discounts", out var discounts) || discounts.ValueKind != JsonValueKind.Array)
        {
            return null;
        }

        long? earliest = null;
        foreach (var discount in discounts.EnumerateArray())
        {
            if (discount.TryGetProperty("discount_end_date", out var end) && end.TryGetInt64(out var seconds) && seconds > 0)
            {
                earliest = earliest is null ? seconds : Math.Min(earliest.Value, seconds);
            }
        }

        return earliest is long s ? DateTimeOffset.FromUnixTimeSeconds(s) : null;
    }

    private static SteamPrice? ParsePriceOverview(JsonElement data)
    {
        if (data.ValueKind != JsonValueKind.Object
            || !data.TryGetProperty("price_overview", out var po)
            || po.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        return new SteamPrice(
            po.GetStringOrNull("currency") ?? "USD",
            po.GetInt32OrDefault("initial"),
            po.GetInt32OrDefault("final"),
            po.GetInt32OrDefault("discount_percent"));
    }

    private static int DiscountPercent(int initial, int final) =>
        initial > 0 && final < initial ? (int)Math.Round((initial - final) * 100m / initial) : 0;

    private async Task<JsonDocument?> GetJsonAsync(string relativeUrl, CancellationToken ct)
    {
        HttpResponseMessage response;
        try
        {
            response = await http.GetAsync(relativeUrl, ct);
        }
        catch (HttpRequestException ex)
        {
            throw new ExternalServiceException("Couldn't reach the Steam store.", ex);
        }

        using (response)
        {
            if (response.StatusCode == HttpStatusCode.TooManyRequests)
            {
                throw new ExternalServiceException("Steam is rate limiting requests. Try again in a few minutes.");
            }

            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("Steam returned {Status} for {Url}", (int)response.StatusCode, relativeUrl);
                throw new ExternalServiceException($"The Steam store returned an error ({(int)response.StatusCode}).");
            }

            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);

            // Steam answers "null" instead of an error when it's throttling.
            if (doc.RootElement.ValueKind == JsonValueKind.Null)
            {
                doc.Dispose();
                logger.LogWarning("Steam returned null for {Url}", relativeUrl);
                return null;
            }

            return doc;
        }
    }
}
