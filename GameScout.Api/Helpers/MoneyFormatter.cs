using System.Globalization;

namespace GameScout.Api.Helpers;

public static class MoneyFormatter
{
    private static readonly Dictionary<string, string> Symbols = new(StringComparer.OrdinalIgnoreCase)
    {
        ["USD"] = "$",
        ["EUR"] = "€",
        ["GBP"] = "£",
        ["CAD"] = "CA$",
        ["AUD"] = "A$",
        ["PHP"] = "₱",
        ["JPY"] = "¥",
    };

    /// <summary>Formats minor units (Steam always uses value × 100) as a readable price, e.g. 1999 USD → "$19.99".</summary>
    public static string Format(int cents, string currency)
    {
        var amount = (cents / 100m).ToString("#,0.00", CultureInfo.InvariantCulture);
        return Symbols.TryGetValue(currency, out var symbol) ? $"{symbol}{amount}" : $"{amount} {currency.ToUpperInvariant()}";
    }
}
