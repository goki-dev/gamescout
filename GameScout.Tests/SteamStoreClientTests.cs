using System.Net;
using GameScout.Api.Configurations;
using GameScout.Api.Helpers;
using GameScout.Api.Services.External;
using GameScout.Tests.Support;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace GameScout.Tests;

public class SteamStoreClientTests
{
    private static SteamStoreClient Client(FixtureHttpHandler handler) =>
        new(handler.CreateClient("https://store.steampowered.com/"), Options.Create(new SteamOptions()), NullLogger<SteamStoreClient>.Instance);

    [Fact]
    public async Task App_details_for_a_game_on_sale()
    {
        var handler = FixtureHttpHandler.FromFile("Steam/appdetails-on-sale.json");

        var details = await Client(handler).GetAppDetailsAsync(1030300, CancellationToken.None);

        Assert.NotNull(details);
        Assert.Equal("Hollow Knight: Silksong", details.Name);
        Assert.Equal("game", details.Type);
        Assert.False(details.IsFree);
        Assert.Equal("4 Sep, 2025", details.ReleaseDate);
        Assert.False(details.IsComingSoon);
        Assert.StartsWith("https://shared.akamai.steamstatic.com/", details.HeaderImageUrl);
        Assert.Equal(new("PHP", 61500, 46125, 25), details.Price);
        Assert.Contains("cc=ph", handler.Requests.Single().Query);
    }

    [Fact]
    public async Task App_details_for_a_free_game_have_no_price()
    {
        var details = await Client(FixtureHttpHandler.FromFile("Steam/appdetails-free.json")).GetAppDetailsAsync(570, CancellationToken.None);

        Assert.NotNull(details);
        Assert.True(details.IsFree);
        Assert.Null(details.Price);
    }

    [Fact]
    public async Task App_details_for_an_unknown_app_are_null()
    {
        var details = await Client(FixtureHttpHandler.FromFile("Steam/appdetails-unknown.json")).GetAppDetailsAsync(999999990, CancellationToken.None);

        Assert.Null(details);
    }

    [Fact]
    public async Task A_null_body_from_steam_is_treated_as_no_data()
    {
        // Steam answers a literal "null" when it's throttling instead of returning an error status.
        var details = await Client(FixtureHttpHandler.WithStatus(HttpStatusCode.OK, "null")).GetAppDetailsAsync(1030300, CancellationToken.None);

        Assert.Null(details);
    }

    [Theory]
    [InlineData(HttpStatusCode.TooManyRequests)]
    [InlineData(HttpStatusCode.InternalServerError)]
    public async Task Steam_errors_become_external_service_errors(HttpStatusCode status)
    {
        var client = Client(FixtureHttpHandler.WithStatus(status));

        await Assert.ThrowsAsync<ExternalServiceException>(() => client.GetAppDetailsAsync(1030300, CancellationToken.None));
    }

    [Fact]
    public async Task Batched_prices()
    {
        var handler = FixtureHttpHandler.FromFile("Steam/appdetails-batch-prices.json");

        var prices = await Client(handler).GetPricesAsync([1030300, 1145360, 570, 999999990], CancellationToken.None);

        Assert.Equal(new("PHP", 61500, 46125, 25), prices[1030300]);
        Assert.Equal(new("PHP", 76500, 76500, 0), prices[1145360]);

        // Free game: Steam sends "data": [] instead of an object. Known, but without a price.
        Assert.True(prices.ContainsKey(570));
        Assert.Null(prices[570]);

        // Unknown app: left out, so callers keep the old price.
        Assert.False(prices.ContainsKey(999999990));

        var query = handler.Requests.Single().Query;
        Assert.Contains("filters=price_overview", query);
        Assert.Contains("appids=1030300,1145360,570,999999990", query);
    }

    [Fact]
    public async Task Search_results()
    {
        var results = await Client(FixtureHttpHandler.FromFile("Steam/storesearch.json")).SearchAsync("hades", CancellationToken.None);

        Assert.Equal([1030300, 1145360, 755800], results.Select(r => r.AppId)); // the "sub" entry is skipped

        var onSale = results[0];
        Assert.Equal("Hollow Knight: Silksong", onSale.Name);
        Assert.Equal(new("PHP", 61500, 46125, 25), onSale.Price); // search has no discount field; it's worked out
        Assert.StartsWith("https://shared.akamai.steamstatic.com/store_item_assets/", onSale.ImageUrl);

        Assert.Equal(0, results[1].Price!.DiscountPercent);
        Assert.Null(results[2].Price); // free game
    }

    [Fact]
    public async Task Store_offers_read_sale_ends_and_discounted_bundles()
    {
        var handler = FixtureHttpHandler.FromFile("Steam/getitems.json");

        var offers = await Client(handler).GetStoreOffersAsync([1030300, 361420, 1145360, 570], CancellationToken.None);

        // The entry with appid 0 (Steam couldn't answer for it) is skipped.
        Assert.Equal([1030300, 361420, 1145360, 570], offers.Keys);

        var silksong = offers[1030300];
        Assert.Equal(DateTimeOffset.FromUnixTimeSeconds(1797271200), silksong.SaleEndsAt);
        var bundle = Assert.Single(silksong.BundleDeals);
        Assert.Equal(new(58558, "Hollow Knight: Silksong & Soundtrack", 60600, 25, DateTimeOffset.FromUnixTimeSeconds(1797271200)), bundle);

        // Best discount first.
        Assert.Equal([61648, 61649], offers[361420].BundleDeals.Select(d => d.BundleId));

        // Not on sale: a bundle's permanent bundle_discount_pct doesn't count as a deal.
        Assert.Null(offers[1145360].SaleEndsAt);
        Assert.Empty(offers[1145360].BundleDeals);

        Assert.Null(offers[570].SaleEndsAt);
        Assert.Empty(offers[570].BundleDeals);

        var request = handler.Requests.Single();
        Assert.Equal("api.steampowered.com", request.Host);
        Assert.Contains("\"country_code\":\"PH\"", Uri.UnescapeDataString(request.Query));
    }
}
