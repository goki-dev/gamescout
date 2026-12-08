using System.Net.Http.Headers;
using System.Text.Json.Serialization;
using GameScout.Api.Configurations;
using GameScout.Api.Data;
using GameScout.Api.Interfaces;
using GameScout.Api.MiddleWare;
using GameScout.Api.Repositories;
using GameScout.Api.Services;
using GameScout.Api.Services.External;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);

// Hosts such as Render and Railway say which port to listen on through PORT.
if (builder.Configuration["PORT"] is { Length: > 0 } port)
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

// Options
builder.Services.Configure<SteamOptions>(builder.Configuration.GetSection(SteamOptions.SectionName));
builder.Services.Configure<ItadOptions>(builder.Configuration.GetSection(ItadOptions.SectionName));
builder.Services.Configure<PriceRefreshOptions>(builder.Configuration.GetSection(PriceRefreshOptions.SectionName));

// Database
var connectionString = DatabaseConnection.Resolve(builder.Configuration)
    ?? throw new InvalidOperationException(
        "No database configured. Locally, run: " +
        "dotnet user-secrets set \"ConnectionStrings:GameScout\" \"Host=localhost;Port=5432;Database=gamescout;Username=postgres;Password=...\" --project GameScout.Api. " +
        "When deployed, set ConnectionStrings__GameScout or DATABASE_URL.");
builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));
builder.Services.AddHealthChecks().AddCheck<DatabaseHealthCheck>("database");

// Hosting providers terminate HTTPS at their proxy and forward plain HTTP with X-Forwarded-* headers. Trust
// them so the app knows the original scheme and client IP (Steam sign-in needs the real https:// address).
// The proxy's address isn't known in advance, so accept the headers from any address.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

// External clients
builder.Services.AddHttpClient<ISteamStoreClient, SteamStoreClient>((sp, http) =>
{
    http.BaseAddress = new Uri(sp.GetRequiredService<IOptions<SteamOptions>>().Value.StoreBaseUrl.TrimEnd('/') + "/");
    http.Timeout = TimeSpan.FromSeconds(15);
    http.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("GameScout", "1.0"));
});
builder.Services.AddHttpClient<IItadClient, ItadClient>((sp, http) =>
{
    http.BaseAddress = new Uri(sp.GetRequiredService<IOptions<ItadOptions>>().Value.BaseUrl.TrimEnd('/') + "/");
    http.Timeout = TimeSpan.FromSeconds(20);
    http.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("GameScout", "1.0"));
});

// Repositories
builder.Services.AddScoped<IGameRepository, GameRepository>();
builder.Services.AddScoped<IWishlistRepository, WishlistRepository>();
builder.Services.AddScoped<IPriceHistoryRepository, PriceHistoryRepository>();

// Services
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<IGameService, GameService>();
builder.Services.AddScoped<IWishlistService, WishlistService>();
builder.Services.AddScoped<IPriceService, PriceService>();
builder.Services.AddScoped<IInsightService, InsightService>();
builder.Services.AddHostedService<PriceRefreshBackgroundService>();

builder.Services
    .AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();

var app = builder.Build();

app.UseForwardedHeaders();
app.UseMiddleware<RequestLoggingMiddleware>();
app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
else
{
    // The host's proxy redirects http:// to https://; HSTS tells browsers to stay on https.
    app.UseHsts();
}

// Creates the database if needed and applies pending migrations, so a fresh clone or a new deployment
// starts with one command. Turn off with Database__MigrateOnStartup=false to migrate separately.
if (app.Configuration.GetValue("Database:MigrateOnStartup", defaultValue: true))
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

// In a deployment the built React app sits in wwwroot. Vite puts content-hashed files in /assets, so those can
// be cached forever; index.html must always be re-checked so new deployments show up.
var staticFiles = new StaticFileOptions
{
    OnPrepareResponse = context =>
    {
        context.Context.Response.Headers.CacheControl = context.Context.Request.Path.StartsWithSegments("/assets")
            ? "public, max-age=31536000, immutable"
            : "no-cache";
    },
};
app.UseDefaultFiles();
app.UseStaticFiles(staticFiles);

// Must come after UseStaticFiles. Without an explicit call, WebApplication runs routing first, the
// index.html fallback below matches every file path, and static files never get served.
app.UseRouting();

app.MapControllers();
app.MapHealthChecks("/health");

// Any other non-API path is a page of the React app (client-side routing). Unknown /api URLs stay 404s.
app.MapFallbackToFile("{*path:regex(^(?!api/).*$)}", "index.html", staticFiles);

app.Run();
