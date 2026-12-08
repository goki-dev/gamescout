using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace GameScout.Api.Data;

/// <summary>Reports unhealthy when PostgreSQL can't be reached, so the host can restart or alert.</summary>
public class DatabaseHealthCheck(AppDbContext db) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default) =>
        await db.Database.CanConnectAsync(cancellationToken)
            ? HealthCheckResult.Healthy()
            : HealthCheckResult.Unhealthy("Can't connect to the database.");
}
