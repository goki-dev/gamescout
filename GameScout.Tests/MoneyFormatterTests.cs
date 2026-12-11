using GameScout.Api.Helpers;

namespace GameScout.Tests;

public class MoneyFormatterTests
{
    [Theory]
    [InlineData(46125, "PHP", "₱461.25")]
    [InlineData(211050, "PHP", "₱2,110.50")]
    [InlineData(1999, "USD", "$19.99")]
    [InlineData(500, "XYZ", "5.00 XYZ")]
    public void Formats_steam_minor_units(int cents, string currency, string expected) =>
        Assert.Equal(expected, MoneyFormatter.Format(cents, currency));
}
