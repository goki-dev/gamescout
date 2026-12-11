using System.Globalization;
using GameScout.Api.DTOs;

namespace GameScout.Api.Helpers;

public readonly record struct PricePoint(DateTimeOffset RecordedAt, int PriceCents);

/// <summary>
/// Turns a price history into lows and a buy recommendation. Pure and stateless so it can be unit tested.
/// </summary>
public static class PriceInsightCalculator
{
    /// <summary>With less tracked history than this, GameScout won't make a buy/wait call.</summary>
    public static readonly TimeSpan MinimumHistory = TimeSpan.FromDays(30);

    public static PriceInsightsResponse Calculate(
        bool isFree,
        int? currentPriceCents,
        int discountPercent,
        string? currency,
        IEnumerable<PricePoint> history,
        DateTimeOffset now)
    {
        var points = history.OrderBy(p => p.RecordedAt).ToList();
        if (currentPriceCents is int current)
        {
            points.Add(new PricePoint(now, current));
        }

        var allTime = LowestSince(points, since: null);
        var low12 = LowestSince(points, now.AddMonths(-12));
        var low6 = LowestSince(points, now.AddMonths(-6));
        DateTimeOffset? historyStart = points.Count > 0 ? points[0].RecordedAt : null;
        var limited = historyStart is null || now - historyStart.Value < MinimumHistory;

        var recommendation = Recommend(isFree, currentPriceCents, discountPercent, currency, allTime, low12, historyStart, limited);

        return new PriceInsightsResponse(currency, allTime, low12, low6, historyStart, limited, recommendation);
    }

    /// <summary>
    /// Lowest price in effect at any time since <paramref name="since"/>. A point recorded before the window
    /// still counts, because that price stayed in effect until the next point.
    /// Ties go to the most recent sighting.
    /// </summary>
    public static PriceLowResponse? LowestSince(IReadOnlyList<PricePoint> sortedPoints, DateTimeOffset? since)
    {
        PriceLowResponse? best = null;
        PricePoint? carriedIn = null;
        DateTimeOffset runStart = default;
        int? previousPrice = null;

        foreach (var point in sortedPoints)
        {
            // Consecutive points at the same price are one stretch (e.g. ITAD's sale start followed by our
            // daily snapshots), so report when that stretch began rather than the latest snapshot.
            if (point.PriceCents != previousPrice)
            {
                runStart = point.RecordedAt;
                previousPrice = point.PriceCents;
            }

            if (since is not null && point.RecordedAt < since.Value)
            {
                carriedIn = point;
                continue;
            }

            var seenAt = since is not null && runStart < since.Value ? since.Value : runStart;
            best = Lower(best, point.PriceCents, seenAt);
        }

        if (carriedIn is PricePoint carried && since is not null)
        {
            best = Lower(best, carried.PriceCents, since.Value);
        }

        return best;
    }

    private static PriceLowResponse Lower(PriceLowResponse? best, int price, DateTimeOffset seenAt)
    {
        if (best is null || price < best.PriceCents || (price == best.PriceCents && seenAt > best.SeenAt))
        {
            return new PriceLowResponse(price, seenAt);
        }

        return best;
    }

    private static RecommendationResponse Recommend(
        bool isFree,
        int? currentPriceCents,
        int discountPercent,
        string? currency,
        PriceLowResponse? allTime,
        PriceLowResponse? low12,
        DateTimeOffset? historyStart,
        bool limited)
    {
        // Wording matches the gamer-style badges in the frontend (Legendary drop, Rare drop, Save your gold, ...).
        if (isFree)
        {
            return new(Verdict.Free, "Free to play. Nothing to wait for.");
        }

        if (currentPriceCents is not int current || currency is null || allTime is null || low12 is null)
        {
            return new(Verdict.Unavailable, "Steam isn't selling this one right now.");
        }

        string Money(int cents) => MoneyFormatter.Format(cents, currency);
        static string Month(DateTimeOffset date) => date.ToString("MMM yyyy", CultureInfo.InvariantCulture);

        if (limited)
        {
            var since = historyStart?.ToString("MMM d", CultureInfo.InvariantCulture) ?? "today";
            return discountPercent > 0
                ? new(Verdict.NotEnoughData, $"{discountPercent}% off, but scouting only started {since}. Too early to call.")
                : new(Verdict.NotEnoughData, $"Scouting since {since}. Check back in a few weeks.");
        }

        if (current <= allTime.PriceCents)
        {
            // Without a discount, current is the regular price, so "never cheaper than now" means it has never
            // sold below full price. That's not a deal, so don't call it a Legendary drop.
            return discountPercent > 0
                ? new(Verdict.BuyNow, $"{discountPercent}% off, the cheapest it's ever dropped. Loot it.")
                : new(Verdict.NeverDiscounted, "Full price, and it's never sold for less. No sale to wait for yet.");
        }

        if (current <= low12.PriceCents)
        {
            return new(Verdict.GoodDeal,
                $"Cheapest in 12 months. Only the {Money(allTime.PriceCents)} drop in {Month(allTime.SeenAt)} beat it.");
        }

        return discountPercent > 0
            ? new(Verdict.Wait, $"It dropped to {Money(low12.PriceCents)} in {Month(low12.SeenAt)}. This sale can be beaten.")
            : new(Verdict.Wait, $"Full price. It dropped to {Money(low12.PriceCents)} as recently as {Month(low12.SeenAt)}.");
    }
}
