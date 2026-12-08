using System.Net.Http.Headers;
using System.Text.Json.Serialization;
using GameScout.Api.Configurations;
using GameScout.Api.Data;
using GameScout.Api.Interfaces;
using GameScout.Api.MiddleWare;
using GameScout.Api.Repositories;
using GameScout.Api.Services;
using GameScout.Api.Services.External;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);

// Options
builder.Services.Configure<SteamOptions>(builder.Configuration.GetSection(SteamOptions.SectionName));
builder.Services.Configure<ItadOptions>(builder.Configuration.GetSection(ItadOptions.SectionName));
builder.Services.Configure<PriceRefreshOptions>(builder.Configuration.GetSection(PriceRefreshOptions.SectionName));

// Database
var connectionString = builder.Configuration.GetConnectionString("GameScout")
    ?? throw new InvalidOperationException(
        "Connection string 'GameScout' is missing. Set it with: " +
        "dotnet user-secrets set \"ConnectionStrings:GameScout\" \"Host=localhost;Port=5432;Database=gamescout;Username=postgres;Password=...\" --project GameScout.Api");
builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));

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

app.UseMiddleware<RequestLoggingMiddleware>();
app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    // Creates the database and applies pending migrations so a fresh clone runs with one command.
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}
else
{
    app.UseHttpsRedirection();
}

app.MapControllers();

app.Run();
