using MyTool.Config;

namespace MyTool.Tests;

public sealed class ConfigLoaderTests
{
    [Theory]
    [InlineData("500", 500)]
    [InlineData("1KB", 1024)]
    [InlineData("1.5mb", 1572864)]
    [InlineData("2GB", 2147483648)]
    public void SizeParser_Parses(string text, long expected)
    {
        Assert.True(SizeParser.TryParse(text, out long bytes));
        Assert.Equal(expected, bytes);
    }

    [Theory]
    [InlineData("")]
    [InlineData("-5MB")]
    [InlineData("lots")]
    public void SizeParser_Rejects(string text) => Assert.False(SizeParser.TryParse(text, out _));

    [Fact]
    public void NoColorEnv_TurnsColourOff()
    {
        string path = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"), "config.json");
        var loader = new ConfigLoader(path, k => string.Equals(k, "NO_COLOR", StringComparison.Ordinal) ? "1" : null);   // MA0006
        Assert.False(loader.Load().Color);
    }
}
