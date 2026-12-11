using GameScout.Api.Entities;
using GameScout.Api.Helpers;
using GameScout.Api.Interfaces;
using GameScout.Api.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;
using Npgsql;

namespace GameScout.Tests;

/// <summary>Two requests touching the same game at once must not end in a 500.</summary>
public class ConcurrencyTests
{
    private const int AppId = 1030300;

    private static DbUpdateException UniqueViolation() =>
        new("duplicate key", new PostgresException("duplicate key value violates unique constraint", "ERROR", "ERROR", PostgresErrorCodes.UniqueViolation));

    private static DbUpdateException OtherDbError() =>
        new("foreign key", new PostgresException("violates foreign key constraint", "ERROR", "ERROR", PostgresErrorCodes.ForeignKeyViolation));

    [Fact]
    public void Only_postgres_unique_violations_count()
    {
        Assert.True(UniqueViolation().IsUniqueViolation());
        Assert.False(OtherDbError().IsUniqueViolation());
        Assert.False(new DbUpdateException("no inner exception").IsUniqueViolation());
    }

    private sealed class GameServiceFixture
    {
        public ISteamStoreClient Steam { get; } = Substitute.For<ISteamStoreClient>();
        public IGameRepository Games { get; } = Substitute.For<IGameRepository>();
        public IPriceService Prices { get; } = Substitute.For<IPriceService>();

        public GameServiceFixture()
        {
            Steam.GetAppDetailsAsync(AppId, Arg.Any<CancellationToken>())
                .Returns(new SteamAppDetails(AppId, "Hollow Knight: Silksong", "game", false, null, null, null, false, new SteamPrice("PHP", 61500, 46125, 25)));
        }

        public GameService Create() => new(
            Steam,
            Games,
            Substitute.For<IWishlistRepository>(),
            Substitute.For<IPriceHistoryRepository>(),
            Prices,
            Substitute.For<IInsightService>(),
            TimeProvider.System);
    }

    [Fact]
    public async Task Creating_a_game_that_another_request_just_created_uses_the_existing_row()
    {
        var f = new GameServiceFixture();
        var existing = new Game { Id = 7, SteamAppId = AppId, Name = "Hollow Knight: Silksong" };

        // Not there at first; after the clash, the other request's row is.
        f.Games.GetBySteamAppIdAsync(AppId, Arg.Any<CancellationToken>()).Returns(null, existing);
        f.Games.SaveChangesAsync(Arg.Any<CancellationToken>()).Returns(_ => throw UniqueViolation(), _ => Task.CompletedTask);

        var game = await f.Create().SyncFromSteamAsync(AppId, CancellationToken.None);

        Assert.Same(existing, game);
        f.Games.Received(1).Detach(Arg.Is<Game>(g => g != existing && g.SteamAppId == AppId));
        f.Prices.Received(1).ApplySteamPrice(existing, Arg.Any<SteamPrice?>(), Arg.Any<DateTimeOffset>());
    }

    [Fact]
    public async Task Other_database_errors_while_creating_a_game_are_not_swallowed()
    {
        var f = new GameServiceFixture();
        f.Games.GetBySteamAppIdAsync(AppId, Arg.Any<CancellationToken>()).Returns((Game?)null);
        f.Games.SaveChangesAsync(Arg.Any<CancellationToken>()).Returns(_ => throw OtherDbError());

        await Assert.ThrowsAsync<DbUpdateException>(() => f.Create().SyncFromSteamAsync(AppId, CancellationToken.None));
        f.Games.DidNotReceive().Detach(Arg.Any<Game>());
    }

    [Fact]
    public async Task Adding_the_same_game_twice_at_once_is_a_conflict()
    {
        var wishlist = Substitute.For<IWishlistRepository>();
        var games = Substitute.For<IGameService>();
        var game = new Game { Id = 7, SteamAppId = AppId, Name = "Hollow Knight: Silksong" };

        // The duplicate check passes (the other add hasn't saved yet), then the unique index catches it.
        wishlist.GetBySteamAppIdAsync(AppId, Arg.Any<CancellationToken>()).Returns((WishlistItem?)null);
        games.SyncFromSteamAsync(AppId, Arg.Any<CancellationToken>()).Returns(game);
        wishlist.SaveChangesAsync(Arg.Any<CancellationToken>()).Returns(_ => throw UniqueViolation());

        var service = new WishlistService(
            wishlist,
            Substitute.For<IPriceHistoryRepository>(),
            games,
            Substitute.For<IPriceService>(),
            Substitute.For<IInsightService>(),
            Substitute.For<ISteamStoreClient>(),
            TimeProvider.System,
            NullLogger<WishlistService>.Instance);

        await Assert.ThrowsAsync<ConflictException>(() => service.AddAsync(AppId, CancellationToken.None));
        wishlist.Received(1).Detach(Arg.Is<WishlistItem>(i => i.GameId == game.Id));
    }
}
