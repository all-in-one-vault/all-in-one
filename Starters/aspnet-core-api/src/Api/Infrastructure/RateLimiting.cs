using System.Globalization;
using System.Security.Claims;
using System.Threading.RateLimiting;

namespace Api.Infrastructure;

public static class RateLimiting
{
    public const string PerUserPolicy = "per-user";

    public static IServiceCollection AddAppRateLimiting(this IServiceCollection services, IConfiguration config)
    {
        int perMinute = config.GetValue("RateLimits:PerMinute", 120);

        services.AddRateLimiter(o =>
        {
            o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            // One bucket per user (or per IP before login). A plain AddFixedWindowLimiter would be ONE bucket for everyone.
            o.AddPolicy(PerUserPolicy, http => RateLimitPartition.GetTokenBucketLimiter(
                partitionKey: http.User.FindFirstValue("sub")
                              ?? http.User.FindFirstValue(ClaimTypes.NameIdentifier)
                              ?? http.Connection.RemoteIpAddress?.ToString()
                              ?? "unknown",
                factory: _ => new TokenBucketRateLimiterOptions
                {
                    TokenLimit = perMinute,
                    TokensPerPeriod = perMinute,
                    ReplenishmentPeriod = TimeSpan.FromMinutes(1),
                    QueueLimit = 0,
                    AutoReplenishment = true,
                }));

            o.OnRejected = (context, _) =>
            {
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out TimeSpan retryAfter))
                {
                    context.HttpContext.Response.Headers.RetryAfter =
                        ((int)Math.Ceiling(retryAfter.TotalSeconds)).ToString(CultureInfo.InvariantCulture);
                }
                return ValueTask.CompletedTask;
            };
        });
        return services;
    }
}
