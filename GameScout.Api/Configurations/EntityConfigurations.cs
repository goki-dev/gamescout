using GameScout.Api.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GameScout.Api.Configurations;

public class GameConfiguration : IEntityTypeConfiguration<Game>
{
    public void Configure(EntityTypeBuilder<Game> builder)
    {
        builder.HasIndex(g => g.SteamAppId).IsUnique();
        builder.Property(g => g.Name).HasMaxLength(512);
        builder.Property(g => g.HeaderImageUrl).HasMaxLength(1024);
        builder.Property(g => g.ShortDescription).HasMaxLength(4000);
        builder.Property(g => g.Currency).HasMaxLength(3);
        builder.Property(g => g.ReleaseDate).HasMaxLength(64);
        builder.Property(g => g.BestBundleName).HasMaxLength(512);
        builder.Property(g => g.ItadGameId).HasMaxLength(64);
    }
}

public class WishlistItemConfiguration : IEntityTypeConfiguration<WishlistItem>
{
    public void Configure(EntityTypeBuilder<WishlistItem> builder)
    {
        // Version 1 has a single wishlist, so a game can appear at most once.
        builder.HasIndex(w => w.GameId).IsUnique();
        builder.HasIndex(w => w.Position);
        builder.HasOne(w => w.Game).WithMany().HasForeignKey(w => w.GameId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class PriceHistoryConfiguration : IEntityTypeConfiguration<PriceHistory>
{
    public void Configure(EntityTypeBuilder<PriceHistory> builder)
    {
        builder.HasIndex(p => new { p.GameId, p.RecordedAt });
        builder.Property(p => p.Currency).HasMaxLength(3);
        builder.Property(p => p.Source).HasConversion<string>().HasMaxLength(32);
        builder.HasOne(p => p.Game).WithMany(g => g.PriceHistory).HasForeignKey(p => p.GameId).OnDelete(DeleteBehavior.Cascade);
    }
}
