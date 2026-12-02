using Microsoft.Extensions.Time.Testing;   // package Microsoft.Extensions.TimeProvider.Testing (PackageReference in the test csproj)

namespace MySolution.Core.Tests;           // nested in MySolution.Core, so no `using MySolution.Core;` (IDE0005 would fail the build)

public sealed class GreeterTests
{
    [Theory]
    [InlineData(9, "Good morning, Sam.")]
    [InlineData(15, "Good afternoon, Sam.")]
    [InlineData(21, "Good evening, Sam.")]
    public void Greet_UsesTimeOfDay(int hour, string expected)
    {
        var clock = new FakeTimeProvider(new DateTimeOffset(2026, 11, 28, hour, 0, 0, TimeSpan.Zero));
        clock.SetLocalTimeZone(TimeZoneInfo.Utc);
        Assert.Equal(expected, new Greeter(clock).Greet("Sam"));
    }
}
