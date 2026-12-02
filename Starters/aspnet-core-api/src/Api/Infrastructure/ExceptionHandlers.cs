using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Api.Infrastructure;

/// <summary>Turns expected database conflicts into 409 ProblemDetails; everything else falls through to 500.</summary>
public sealed class ConflictExceptionHandler(IProblemDetailsService problems, ILogger<ConflictExceptionHandler> logger)
    : IExceptionHandler
{
    // CA1725: parameter names must match IExceptionHandler's
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        string? detail = exception switch
        {
            DbUpdateConcurrencyException => "This item was changed by someone else. Reload it and try again.",
            DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } }
                => "An item with the same key already exists.",
            _ => null,
        };
        if (detail is null) return false;

        if (logger.IsEnabled(LogLevel.Information))                     // CA1873: skip GetType() when not logging
        {
            logger.LogInformation("Conflict on {Path}: {Type}", httpContext.Request.Path, exception.GetType().Name);
        }
        httpContext.Response.StatusCode = StatusCodes.Status409Conflict;
        return await problems.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Conflict",
                Detail = detail,
                Type = "https://tools.ietf.org/html/rfc9110#section-15.5.10",
            },
        });
    }
}
