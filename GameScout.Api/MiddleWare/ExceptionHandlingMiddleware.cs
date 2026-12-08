using GameScout.Api.Helpers;
using Microsoft.AspNetCore.Mvc;

namespace GameScout.Api.MiddleWare;

/// <summary>Turns exceptions into RFC 7807 problem responses so the frontend always gets a readable message.</summary>
public class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // The client went away; nothing to respond to.
        }
        catch (Exception ex)
        {
            var (status, title, detail) = ex switch
            {
                NotFoundException => (StatusCodes.Status404NotFound, "Not found", ex.Message),
                ConflictException => (StatusCodes.Status409Conflict, "Conflict", ex.Message),
                BadRequestException => (StatusCodes.Status400BadRequest, "Bad request", ex.Message),
                ExternalServiceException => (StatusCodes.Status502BadGateway, "Upstream service error", ex.Message),
                _ => (StatusCodes.Status500InternalServerError, "Server error", "Something went wrong on our side."),
            };

            if (status >= 500)
            {
                logger.LogError(ex, "Request {Method} {Path} failed", context.Request.Method, context.Request.Path);
            }

            if (context.Response.HasStarted)
            {
                throw;
            }

            context.Response.Clear();
            context.Response.StatusCode = status;
            await context.Response.WriteAsJsonAsync(
                new ProblemDetails { Status = status, Title = title, Detail = detail, Instance = context.Request.Path },
                options: null,
                contentType: "application/problem+json");
        }
    }
}
