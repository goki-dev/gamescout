using GameScout.Api.DTOs;
using GameScout.Api.Helpers;

namespace GameScout.Tests;

public class PriceInsightCalculatorTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 8, 12, 0, 0, TimeSpan.Zero);

    private static PricePoint At(int daysAgo, int cents) => new(Now.AddDays(-daysAgo), cents);

    private static PriceInsightsResponse Calc(int? current, int discount, params PricePoint[] history) =>
        PriceInsightCalculator.Calculate(isFree: false, current, discount, "USD", history, Now);

    [Fact]
    public void LowestSince_counts_price_carried_into_the_window()
    {
        // $5 set 400 days ago and unchanged until 100 days ago, so it was in effect 12 months ago.
        var points = new[] { At(400, 500), At(100, 2000) };

        var low12 = PriceInsightCalculator.LowestSince(points, Now.AddMonths(-12));

        Assert.NotNull(low12);
        Assert.Equal(500, low12.PriceCents);
        Assert.Equal(Now.AddMonths(-12), low12.SeenAt);
    }

    [Fact]
    public void LowestSince_prefers_most_recent_sighting_on_ties()
    {
        var points = new[] { At(300, 999), At(200, 1999), At(50, 999) };

        var low = PriceInsightCalculator.LowestSince(points, since: null);

        Assert.Equal(Now.AddDays(-50), low!.SeenAt);
    }

    [Fact]
    public void Lows_for_each_window_are_separate()
    {
        var result = Calc(2000, 0, At(700, 300), At(690, 2000), At(300, 800), At(290, 2000), At(60, 1200), At(50, 2000));

        Assert.Equal(300, result.AllTimeLow!.PriceCents);
        Assert.Equal(800, result.Low12Months!.PriceCents);
        Assert.Equal(1200, result.Low6Months!.PriceCents);
        Assert.False(result.HasLimitedHistory);
    }

    [Fact]
    public void At_all_time_low_on_sale_is_buy_now()
    {
        var result = Calc(500, 75, At(400, 2000), At(200, 500), At(190, 2000));

        Assert.Equal(Verdict.BuyNow, result.Recommendation.Verdict);
    }

    [Fact]
    public void Full_price_that_has_never_been_cheaper_is_never_discounted_not_buy_now()
    {
        var result = Calc(2000, 0, At(400, 2000), At(200, 2000));

        Assert.Equal(Verdict.NeverDiscounted, result.Recommendation.Verdict);
        Assert.Equal("Full price, and it's never sold for less. No sale to wait for yet.", result.Recommendation.Reason);
    }

    [Fact]
    public void Permanent_price_cut_to_a_new_low_is_never_discounted()
    {
        // The regular price dropped from $30 to $20 for good; nothing has ever been cheaper than $20.
        var result = Calc(2000, 0, At(400, 3000), At(100, 2000));

        Assert.Equal(Verdict.NeverDiscounted, result.Recommendation.Verdict);
    }

    [Fact]
    public void Full_price_after_past_sales_is_wait()
    {
        var result = Calc(2000, 0, At(400, 2000), At(100, 1000), At(90, 2000));

        Assert.Equal(Verdict.Wait, result.Recommendation.Verdict);
    }

    [Fact]
    public void Never_discounted_with_short_history_is_still_not_enough_data()
    {
        var result = Calc(2000, 0, At(5, 2000));

        Assert.Equal(Verdict.NotEnoughData, result.Recommendation.Verdict);
    }

    [Fact]
    public void Lowest_in_a_year_but_above_all_time_low_is_good_deal()
    {
        var result = Calc(800, 60, At(600, 2000), At(500, 300), At(490, 2000));

        Assert.Equal(Verdict.GoodDeal, result.Recommendation.Verdict);
    }

    [Fact]
    public void Sale_that_was_beaten_recently_is_wait()
    {
        var result = Calc(1000, 50, At(300, 2000), At(100, 500), At(90, 2000));

        Assert.Equal(Verdict.Wait, result.Recommendation.Verdict);
        Assert.Equal("It dropped to $5.00 in Aug 2026. This sale can be beaten.", result.Recommendation.Reason);
    }

    [Fact]
    public void Short_history_gives_not_enough_data_even_at_its_low()
    {
        var result = Calc(500, 75, At(5, 2000));

        Assert.True(result.HasLimitedHistory);
        Assert.Equal(Verdict.NotEnoughData, result.Recommendation.Verdict);
    }

    [Fact]
    public void Current_price_counts_toward_lows()
    {
        var result = Calc(400, 80, At(400, 2000), At(200, 500), At(190, 2000));

        Assert.Equal(400, result.AllTimeLow!.PriceCents);
        Assert.Equal(Now, result.AllTimeLow.SeenAt);
        Assert.Equal(Verdict.BuyNow, result.Recommendation.Verdict);
    }

    [Fact]
    public void Low_reports_when_an_ongoing_sale_started_not_the_latest_snapshot()
    {
        // ITAD recorded the sale 5 days ago; GameScout snapshotted the same price today.
        var result = Calc(3849, 45, At(400, 6999), At(5, 3849), At(0, 3849));

        Assert.Equal(3849, result.AllTimeLow!.PriceCents);
        Assert.Equal(Now.AddDays(-5), result.AllTimeLow.SeenAt);
    }

    [Fact]
    public void Repeated_lows_report_the_most_recent_stretch()
    {
        var points = new[] { At(300, 3599), At(290, 5999), At(60, 3599), At(50, 5999) };

        var low = PriceInsightCalculator.LowestSince(points, since: null);

        Assert.Equal(Now.AddDays(-60), low!.SeenAt);
    }

    [Fact]
    public void Free_and_unavailable_games()
    {
        var free = PriceInsightCalculator.Calculate(true, null, 0, null, [], Now);
        var unavailable = Calc(null, 0, At(400, 2000));

        Assert.Equal(Verdict.Free, free.Recommendation.Verdict);
        Assert.Equal(Verdict.Unavailable, unavailable.Recommendation.Verdict);
    }
}
