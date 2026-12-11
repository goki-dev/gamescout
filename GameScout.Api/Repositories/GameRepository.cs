using GameScout.Api.Data;
using GameScout.Api.Entities;
using GameScout.Api.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GameScout.Api.Repositories;

public class GameRepository(AppDbContext db) : IGameRepository
{
    public Task<Game?> GetBySteamAppIdAsync(int appId, CancellationToken ct) =>
        db.Games.FirstOrDefaultAsync(g => g.SteamAppId == appId, ct);

    public void Add(Game game) => db.Games.Add(game);

    public void Detach(Game game) => db.Entry(game).State = EntityState.Detached;

    public Task SaveChangesAsync(CancellationToken ct) => db.SaveChangesAsync(ct);
}
