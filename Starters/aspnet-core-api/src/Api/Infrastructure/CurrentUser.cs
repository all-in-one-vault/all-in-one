using System.Security.Claims;

namespace Api.Infrastructure;

public static class CurrentUser
{
    /// <summary>The token subject. JwtBearer may map "sub" to NameIdentifier, so check both.</summary>
    public static string GetUserId(this ClaimsPrincipal user) =>
        user.FindFirstValue("sub")
        ?? user.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException("Authenticated user has no subject claim.");
}
