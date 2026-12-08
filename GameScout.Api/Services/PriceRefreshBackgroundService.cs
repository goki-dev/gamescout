using GameScout.Api.Configurations;
using GameScout.Api.Interfaces;
using Microsoft.Extensions.Options;

namespace GameScout.Api.Services;

/// <summary>Periodically refreshes wishlist prices so history builds up without anyone opening the app.</summary>
public class PriceRefreshBackgroundService(
    IServiceScopeFactory scopes,
    IOptions<PriceRefreshOptions> options,
    ILogger<PriceRefreshBackgroundService> logger) : BackgroundService
{
    private static readonly TimeSpan StartupDelay = TimeSpan.FromSeconds(30);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var settings = options.Value;
        if (!settings.Enabled)
        {
            logger.LogInformation("Background price refresh is disabled");
            return;
        }

        var interval = TimeSpan.FromHours(Math.Max(settings.IntervalHours, 0.25));

        try
        {
            await Task.Delay(StartupDelay, stoppingToken);
            using var timer = new PeriodicTimer(interval);
            do
            {
                await RefreshOnceAsync(stoppingToken);
            }
            while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // Shutting down.
        }
    }

    private async Task RefreshOnceAsync(CancellationToken ct)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var wishlist = scope.ServiceProvider.GetRequiredService<IWishlistService>();
            await wishlist.RefreshPricesAsync(ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "Background price refresh failed; will retry next interval");
        }
    }
}
