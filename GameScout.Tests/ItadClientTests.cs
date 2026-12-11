using System.Net;
using GameScout.Api.Configurations;
using GameScout.Api.Services.External;
using GameScout.Tests.Support;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace GameScout.Tests;

public class ItadClientTests
{
    private static ItadClient Client(FixtureHttpHandler handler) =>
        new(
            handler.CreateClient("https://api.isthereanydeal.com/"),
            Options.Create(new ItadOptions { ApiKey = "test-key" }),
            Options.Create(new SteamOptions { CountryCode = "ph" }),
            NullLogger<ItadClient>.Instance);

    [Fact]
    public async Task Lookup_finds_the_itad_game_id()
    {
        var handler = FixtureHttpHandler.FromFile("Itad/lookup-found.json");

        var id = await Client(handler).LookupGameIdAsync(1030300, CancellationToken.None);

        Assert.Equal("018d937f-21e1-728e-86d7-9acb3c59f2bb", id);
        Assert.Contains("appid=1030300", handler.Requests.Single().Query);
    }

    [Fact]
    public async Task Lookup_of_an_unknown_game_is_null()
    {
        var id = await Client(FixtureHttpHandler.FromFile("Itad/lookup-not-found.json")).LookupGameIdAsync(1, CancellationToken.None);

        Assert.Null(id);
    }

    [Fact]
    public async Task Lookup_errors_are_treated_as_unknown()
    {
        var id = await Client(FixtureHttpHandler.WithStatus(HttpStatusCode.Forbidden)).LookupGameIdAsync(1030300, CancellationToken.None);

        Assert.Null(id);
    }

    [Fact]
    public async Task History_is_parsed_oldest_first_in_steam_minor_units()
    {
        var handler = FixtureHttpHandler.FromFile("Itad/history.json");

        var points = await Client(handler).GetSteamHistoryAsync("game-id", new DateTimeOffset(2003, 1, 1, 0, 0, 0, TimeSpan.Zero), CancellationToken.None);

        // The "deal": null entry is skipped.
        Assert.Equal(3, points.Count);

        Assert.Equal(new(new DateTimeOffset(2025, 9, 4, 14, 0, 0, TimeSpan.Zero), 61500, 61500, 0, "PHP"), points[0]);

        // No "regular" price: falls back to the deal price.
        Assert.Equal(49200, points[1].PriceCents);
        Assert.Equal(49200, points[1].RegularPriceCents);
        Assert.Equal(20, points[1].DiscountPercent);

        Assert.Equal(new(new DateTimeOffset(2026, 12, 4, 18, 2, 11, TimeSpan.Zero), 46125, 61500, 25, "PHP"), points[2]);
        Assert.All(points, p => Assert.Equal(TimeSpan.Zero, p.Timestamp.Offset));

        var query = handler.Requests.Single().Query;
        Assert.Contains("country=PH", query);
        Assert.Contains("shops=61", query);
        Assert.Contains("key=test-key", query);
    }

    [Fact]
    public async Task History_errors_give_no_points()
    {
        var points = await Client(FixtureHttpHandler.WithStatus(HttpStatusCode.InternalServerError))
            .GetSteamHistoryAsync("game-id", DateTimeOffset.UnixEpoch, CancellationToken.None);

        Assert.Empty(points);
    }
}
