using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace GameScout.Api.Helpers;

public static class DbExceptions
{
    /// <summary>
    /// True when the save broke a unique index, e.g. two requests creating the same game at the same moment.
    /// </summary>
    public static bool IsUniqueViolation(this DbUpdateException ex) =>
        ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };
}
