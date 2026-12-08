using GameScout.Api.Configurations;
using Microsoft.Extensions.Configuration;
using Npgsql;

namespace GameScout.Tests;

public class DatabaseConnectionTests
{
    private static IConfiguration Config(params (string Key, string Value)[] values) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(values.Select(v => new KeyValuePair<string, string?>(v.Key, v.Value)))
            .Build();

    [Fact]
    public void FromUrl_converts_a_postgres_url()
    {
        var cs = new NpgsqlConnectionStringBuilder(
            DatabaseConnection.FromUrl("postgres://scout:p%40ss%3Aword@db.example.com:6543/gamescout?sslmode=require"));

        Assert.Equal("db.example.com", cs.Host);
        Assert.Equal(6543, cs.Port);
        Assert.Equal("gamescout", cs.Database);
        Assert.Equal("scout", cs.Username);
        Assert.Equal("p@ss:word", cs.Password);
        Assert.Equal(SslMode.Require, cs.SslMode);
    }

    [Fact]
    public void FromUrl_defaults_the_port_and_reads_dashed_ssl_modes()
    {
        var cs = new NpgsqlConnectionStringBuilder(
            DatabaseConnection.FromUrl("postgresql://scout:secret@db.example.com/gamescout?sslmode=verify-full"));

        Assert.Equal(5432, cs.Port);
        Assert.Equal(SslMode.VerifyFull, cs.SslMode);
    }

    [Fact]
    public void FromUrl_rejects_other_schemes()
    {
        Assert.Throws<InvalidOperationException>(() => DatabaseConnection.FromUrl("mysql://u:p@host/db"));
    }

    [Fact]
    public void Resolve_prefers_the_named_connection_string()
    {
        var config = Config(
            ("ConnectionStrings:GameScout", "Host=local;Database=a"),
            ("DATABASE_URL", "postgres://u:p@remote/b"));

        Assert.Equal("Host=local;Database=a", DatabaseConnection.Resolve(config));
    }

    [Fact]
    public void Resolve_falls_back_to_DATABASE_URL_and_returns_null_when_neither_is_set()
    {
        Assert.Contains("Host=remote", DatabaseConnection.Resolve(Config(("DATABASE_URL", "postgres://u:p@remote/b"))));
        Assert.Null(DatabaseConnection.Resolve(Config()));
    }
}
